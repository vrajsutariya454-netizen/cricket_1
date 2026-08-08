from datetime import timedelta, datetime
from sqlalchemy.orm import Session
from ..db import models, schemas
from ..core.security import verify_password, create_access_token
from ..core.config import settings
from fastapi import Depends, HTTPException, status
from ..db.session import get_db

def authenticate_user(db: Session, email: str, password: str):
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

def get_current_user(token: str = Depends(...)):
    # placeholder; actual implementation uses FastAPI Depends with OAuth2PasswordBearer
    raise NotImplementedError

def get_current_active_user(current_user: models.User = Depends(get_current_user)):
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user
