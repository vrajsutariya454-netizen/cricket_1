from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import cast
from ..db import models, schemas

def compute_stats(db: Session) -> schemas.StatsResponse:
    """Compute aggregate counts across dimension & delivery tables."""
    total_players = db.query(func.count(models.DimPlayer.id)).scalar() or 0
    total_matches = db.query(func.count(models.DimMatch.id)).scalar() or 0
    total_deliveries = db.query(func.count(models.CleanDelivery.id)).scalar() or 0
    total_teams = db.query(func.count(models.DimTeam.id)).scalar() or 0
    total_venues = db.query(func.count(models.DimVenue.id)).scalar() or 0

    last_upload_record = (
        db.query(models.UploadHistory)
        .order_by(models.UploadHistory.uploaded_at.desc())
        .first()
    )
    last_upload = cast(datetime | None, last_upload_record.uploaded_at) if last_upload_record else None

    return schemas.StatsResponse(
        total_players=total_players,
        total_matches=total_matches,
        total_deliveries=total_deliveries,
        total_teams=total_teams,
        total_venues=total_venues,
        last_upload=last_upload
    )
