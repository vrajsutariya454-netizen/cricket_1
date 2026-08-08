from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from ..services import upload as upload_service
from ..db import models, schemas
from ..db.session import get_db

router = APIRouter()

@router.post("/upload", response_model=schemas.UploadResponse)
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if file.content_type != "text/csv":
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    # Read file into memory (could be streamed for large files)
    content = await file.read()
    try:
        result = upload_service.handle_upload(db, file.filename or "unknown.csv", content)
    except upload_service.ValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return result

@router.get("/upload-history", response_model=list[schemas.UploadHistoryItem])
def get_upload_history(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return upload_service.get_history(db, skip, limit)

@router.delete("/upload-history/{upload_id}")
def delete_upload_history(upload_id: int, db: Session = Depends(get_db)):
    upload_service.delete_history(db, upload_id)
    return {"detail": "Upload history entry deleted"}

@router.get("/etl-summary/{upload_id}", response_model=schemas.ETLSummary)
def get_etl_summary(upload_id: int, db: Session = Depends(get_db)):
    summary = upload_service.get_etl_summary(db, upload_id)
    if not summary:
        raise HTTPException(status_code=404, detail="ETL summary not found")
    return summary

@router.get("/etl-logs", response_model=list[schemas.ETLLogItem])
def get_etl_logs(upload_id: str | None = None, limit: int = 50, db: Session = Depends(get_db)):
    query = db.query(models.ETLLog)
    if upload_id and upload_id != "all":
        try:
            query = query.filter(models.ETLLog.upload_id == int(upload_id))
        except ValueError:
            pass
    return query.order_by(models.ETLLog.created_at.desc()).limit(limit).all()

