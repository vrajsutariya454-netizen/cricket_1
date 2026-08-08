import time
from sqlalchemy.orm import Session
from ..db import models, schemas
from ..core.logging import get_logger
from . import etl
from ..utils import validators

logger = get_logger(__name__)


class ValidationError(Exception):
    """Custom exception for upload validation failures."""
    pass


def _ensure_system_user(db: Session) -> int:
    """Ensure a system user exists for anonymous uploads (no auth required).
    Creates one if missing, then returns its id.
    """
    user = db.query(models.User).filter(models.User.email == "system@coverdrive.internal").first()
    if not user:
        user = models.User(
            email="system@coverdrive.internal",
            hashed_password="!disabled",
            full_name="System",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return int(user.id)


def handle_upload(db: Session, filename: str, file_bytes: bytes) -> schemas.UploadResponse:
    """Process an uploaded CSV file end-to-end.

    1. Validate raw CSV columns.
    2. Create upload_history row and commit (required for FK in raw_deliveries).
    3. Run ETL: raw insert -> clean -> fact -> dimensions -> SQL views.
    4. Update upload_history with final metrics.
    """
    start_time = time.time()
    logger.info(f"Upload started: {filename}")

    # 1. Validate raw columns
    try:
        df = validators.read_csv_to_dataframe(file_bytes)
        validators.validate_columns(df)
    except Exception as exc:
        logger.exception(f"CSV validation error for {filename}: {exc}")
        raise ValidationError(str(exc))

    # 2. Ensure system user exists, commit upload_history BEFORE ETL
    user_id = _ensure_system_user(db)
    upload_entry = models.UploadHistory(
        user_id=user_id,
        filename=filename,
        rows_imported=len(df),
        status="processing",
    )
    db.add(upload_entry)
    db.commit()
    db.refresh(upload_entry)

    # 3. Run ETL pipeline (incremental: only new match_ids processed)
    try:
        etl_result = etl.run_etl(db, df, int(upload_entry.id))
    except Exception as exc:
        upload_entry.status = "failed"
        upload_entry.message = str(exc)
        db.commit()
        logger.exception(f"ETL failed for {filename}: {exc}")
        raise ValidationError(f"ETL error: {exc}")

    # 4. Finalise upload history record
    processing_time = time.time() - start_time
    upload_entry.rows_imported = etl_result.get("rows_read", 0)
    upload_entry.duplicates_removed = etl_result.get("duplicates_removed", 0)
    upload_entry.processing_time_seconds = processing_time
    upload_entry.status = etl_result.get("status", "completed")
    upload_entry.message = etl_result.get("message", "")

    # Store the primary match_id from file for history tracking
    match_ids_in_file = etl_result.get("match_ids_in_file", [])
    if match_ids_in_file:
        upload_entry.match_id = match_ids_in_file[0]

    db.commit()

    logger.info(f"Upload finished: {filename} | status={upload_entry.status} | {processing_time:.2f}s")
    return schemas.UploadResponse(
        upload_id=int(upload_entry.id),
        filename=filename,
        match_ids_in_file=etl_result.get("match_ids_in_file", []),
        match_ids_skipped=etl_result.get("match_ids_skipped", []),
        match_ids_inserted=etl_result.get("match_ids_inserted", []),
        rows_read=etl_result.get("rows_read", 0),
        rows_inserted=etl_result.get("rows_inserted", 0),
        duplicates_removed=etl_result.get("duplicates_removed", 0),
        missing_values_fixed=etl_result.get("missing_values_fixed", 0),
        invalid_rows_removed=etl_result.get("invalid_rows_removed", 0),
        processing_time_seconds=processing_time,
        status=upload_entry.status,
        message=upload_entry.message,
    )


def get_history(db: Session, skip: int = 0, limit: int = 100):
    return (
        db.query(models.UploadHistory)
        .order_by(models.UploadHistory.uploaded_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def delete_history(db: Session, upload_id: int):
    record = db.query(models.UploadHistory).filter(models.UploadHistory.id == upload_id).first()
    if not record:
        raise ValidationError("Upload history not found")
    db.delete(record)
    db.commit()


def get_etl_summary(db: Session, upload_id: int):
    return db.query(models.UploadHistory).filter(models.UploadHistory.id == upload_id).first()
