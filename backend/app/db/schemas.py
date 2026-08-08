from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field

# ---------- Auth Schemas ----------
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: Optional[str] = None

class UserRead(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    user_id: Optional[int] = None

# ---------- Upload Schemas ----------
class UploadResponse(BaseModel):
    upload_id: int
    filename: str
    match_ids_in_file: List[int] = []
    match_ids_skipped: List[int] = []
    match_ids_inserted: List[int] = []
    rows_read: int
    rows_inserted: int
    duplicates_removed: int
    missing_values_fixed: int
    invalid_rows_removed: int
    processing_time_seconds: float
    status: str
    message: str = ""

class UploadHistoryItem(BaseModel):
    id: int
    filename: str
    match_id: Optional[int] = None
    uploaded_at: datetime
    rows_imported: int
    duplicates_removed: int
    processing_time_seconds: float
    status: str
    message: Optional[str] = None

    model_config = {"from_attributes": True}

class ETLLogItem(BaseModel):
    id: int
    upload_id: int
    step: str
    message: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

class ETLSummary(BaseModel):
    upload_id: int
    rows_read: int
    rows_inserted: int
    duplicates_removed: int
    missing_values_fixed: int
    invalid_rows_removed: int
    new_players_added: int
    processing_time_seconds: float
    status: str

    model_config = {"from_attributes": True}

# ---------- Stats Schemas ----------
class StatsResponse(BaseModel):
    total_players: int
    total_matches: int
    total_deliveries: int
    total_teams: int
    total_venues: int
    last_upload: Optional[datetime] = None

    model_config = {"from_attributes": True}
