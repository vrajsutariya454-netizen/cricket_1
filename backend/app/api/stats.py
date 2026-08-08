import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..services import stats as stats_service
from ..db import schemas
from ..db.session import get_db

router = APIRouter()

@router.get("/stats", response_model=schemas.StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    try:
        return stats_service.compute_stats(db)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
