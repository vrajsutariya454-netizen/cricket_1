from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .base import Base

# ---------- User ----------
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    uploads = relationship("UploadHistory", back_populates="user")

# ---------- Upload History ----------
class UploadHistory(Base):
    __tablename__ = "upload_history"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String, nullable=False)
    match_id = Column(Integer, nullable=True)          # primary match_id in the file
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    rows_imported = Column(Integer, default=0)
    duplicates_removed = Column(Integer, default=0)
    processing_time_seconds = Column(Float, default=0.0)
    status = Column(String, default="pending")         # processing | completed | skipped | failed
    message = Column(String, nullable=True)            # e.g. "Match already exists. Upload skipped."

    user = relationship("User", back_populates="uploads")
    etl_logs = relationship("ETLLog", back_populates="upload", cascade="all, delete-orphan")

# ---------- ETL Log ----------
class ETLLog(Base):
    __tablename__ = "etl_logs"
    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(Integer, ForeignKey("upload_history.id"), nullable=False)
    step = Column(String, nullable=False)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    upload = relationship("UploadHistory", back_populates="etl_logs")

# ---------- Dimension Tables ----------
class DimPlayer(Base):
    __tablename__ = "dim_players"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)
    country = Column(String, nullable=True)

class DimTeam(Base):
    __tablename__ = "dim_teams"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)

class DimVenue(Base):
    __tablename__ = "dim_venues"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)
    city = Column(String, nullable=True)

class DimMatch(Base):
    __tablename__ = "dim_matches"
    id = Column(Integer, primary_key=True)
    season = Column(String, nullable=True)
    start_date = Column(String, nullable=True)
    venue_id = Column(Integer, ForeignKey("dim_venues.id"), nullable=True)

# ---------- Raw Deliveries ----------
class RawDelivery(Base):
    __tablename__ = "raw_deliveries"
    id = Column(Integer, primary_key=True, autoincrement=True)
    upload_id = Column(Integer, ForeignKey("upload_history.id"), nullable=False)
    match_id = Column(Integer, nullable=True)
    season = Column(String, nullable=True)
    start_date = Column(String, nullable=True)
    venue = Column(String, nullable=True)
    innings = Column(Integer, nullable=True)
    ball = Column(Float, nullable=True)
    actual_delivery = Column(Float, nullable=True)
    batting_team = Column(String, nullable=True)
    bowling_team = Column(String, nullable=True)
    striker = Column(String, nullable=True)
    non_striker = Column(String, nullable=True)
    bowler = Column(String, nullable=True)
    runs_off_bat = Column(Integer, nullable=True)
    extras = Column(Integer, nullable=True)
    wides = Column(Integer, nullable=True)
    noballs = Column(Integer, nullable=True)
    byes = Column(Integer, nullable=True)
    legbyes = Column(Integer, nullable=True)
    wicket_type = Column(String, nullable=True)
    player_dismissed = Column(String, nullable=True)

# ---------- Clean / Fact Deliveries ----------
class CleanDelivery(Base):
    __tablename__ = "clean_deliveries"
    id = Column(Integer, primary_key=True, autoincrement=True)
    upload_id = Column(Integer, ForeignKey("upload_history.id"), nullable=False)
    match_id = Column(Integer, nullable=False)
    innings = Column(Integer, nullable=False)
    over = Column(Integer, nullable=False)
    ball_number = Column(Integer, nullable=False)
    batsman = Column(String, nullable=False)
    bowler = Column(String, nullable=False)
    batsman_id = Column(Integer, ForeignKey("dim_players.id"), nullable=True)
    bowler_id = Column(Integer, ForeignKey("dim_players.id"), nullable=True)
    total_runs = Column(Integer, nullable=False)
    is_boundary = Column(Integer, default=0)
    is_dot_ball = Column(Integer, default=0)
    is_wicket = Column(Integer, default=0)
    over_phase = Column(String, nullable=True)

class FactDelivery(Base):
    __tablename__ = "fact_deliveries"
    id = Column(Integer, primary_key=True, autoincrement=True)
    clean_delivery_id = Column(Integer, ForeignKey("clean_deliveries.id"), nullable=False)
    match_id = Column(Integer, nullable=False)
    innings = Column(Integer, nullable=False)
    over = Column(Integer, nullable=False)
    ball_number = Column(Integer, nullable=False)
    batsman = Column(String, nullable=False)
    bowler = Column(String, nullable=False)
    total_runs = Column(Integer, nullable=False)
    is_boundary = Column(Integer, default=0)
    is_dot_ball = Column(Integer, default=0)
    is_wicket = Column(Integer, default=0)
    over_phase = Column(String, nullable=True)
    strike_rate = Column(Float, nullable=True)
    economy = Column(Float, nullable=True)
