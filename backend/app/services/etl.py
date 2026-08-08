import json
import pandas as pd
import numpy as np
from typing import Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import models
from ..core.logging import get_logger

logger = get_logger(__name__)

def _get_existing_match_ids(db: Session) -> set:
    """Fetch all match_ids already stored in dim_matches (single source of truth)."""
    rows = db.execute(text("SELECT id FROM dim_matches")).fetchall()
    return {row[0] for row in rows}


def run_etl(db: Session, df: pd.DataFrame, upload_id: int) -> Dict[str, Any]:
    """Incremental ETL Pipeline — appends only NEW matches to PostgreSQL.

    Incremental strategy:
    - Extract unique match_ids from uploaded CSV.
    - Compare against dim_matches (existing matches).
    - Skip already-existing match_ids entirely (no data modified).
    - Process and insert only new match_ids.
    - Always refresh SQL views after any insert.

    Returns a result dict including match_ids_skipped and match_ids_inserted.
    """
    rows_read = len(df)
    logger.info(f"Incremental ETL started: upload_id={upload_id}, rows={rows_read}")

    # ── INCREMENTAL CHECK: determine which match_ids are new vs. existing ──────
    all_match_ids_in_file = sorted(df["match_id"].dropna().astype(int).unique().tolist())
    existing_match_ids = _get_existing_match_ids(db)

    new_match_ids = [m for m in all_match_ids_in_file if m not in existing_match_ids]
    skipped_match_ids = [m for m in all_match_ids_in_file if m in existing_match_ids]

    logger.info(f"Match IDs in file: {all_match_ids_in_file}")
    logger.info(f"Already in DB (skip): {skipped_match_ids}")
    logger.info(f"New (will insert): {new_match_ids}")

    # ── CASE: ALL matches already exist ───────────────────────────────────────
    if not new_match_ids:
        msg = f"Match already exists. Upload skipped. (match_ids: {skipped_match_ids})"
        logger.warning(msg)
        return {
            "rows_read": rows_read,
            "rows_inserted": 0,
            "duplicates_removed": 0,
            "missing_values_fixed": 0,
            "invalid_rows_removed": 0,
            "match_ids_in_file": all_match_ids_in_file,
            "match_ids_skipped": skipped_match_ids,
            "match_ids_inserted": [],
            "status": "skipped",
            "message": msg,
        }

    # ── Filter DataFrame to ONLY new match_ids ────────────────────────────────
    df = df[df["match_id"].astype(int).isin(new_match_ids)].copy()
    logger.info(f"Processing {len(df)} rows for {len(new_match_ids)} new match(es).")

    # 1️⃣ Insert into raw_deliveries exactly as received
    raw_records = []
    for _, row in df.iterrows():
        raw_records.append(models.RawDelivery(
            upload_id=upload_id,
            match_id=int(row["match_id"]) if pd.notnull(row.get("match_id")) else None,
            season=str(row["season"]) if pd.notnull(row.get("season")) else None,
            start_date=str(row["start_date"]) if pd.notnull(row.get("start_date")) else None,
            venue=str(row["venue"]) if pd.notnull(row.get("venue")) else None,
            innings=int(row["innings"]) if pd.notnull(row.get("innings")) else None,
            ball=float(row["ball"]) if pd.notnull(row.get("ball")) else None,
            actual_delivery=float(row["actual_delivery"]) if pd.notnull(row.get("actual_delivery")) else None,
            batting_team=str(row["batting_team"]) if pd.notnull(row.get("batting_team")) else None,
            bowling_team=str(row["bowling_team"]) if pd.notnull(row.get("bowling_team")) else None,
            striker=str(row["striker"]) if pd.notnull(row.get("striker")) else None,
            non_striker=str(row["non_striker"]) if pd.notnull(row.get("non_striker")) else None,
            bowler=str(row["bowler"]) if pd.notnull(row.get("bowler")) else None,
            runs_off_bat=int(row["runs_off_bat"]) if pd.notnull(row.get("runs_off_bat")) else 0,
            extras=int(row["extras"]) if pd.notnull(row.get("extras")) else 0,
            wides=int(row["wides"]) if pd.notnull(row.get("wides")) else 0,
            noballs=int(row["noballs"]) if pd.notnull(row.get("noballs")) else 0,
            byes=int(row["byes"]) if pd.notnull(row.get("byes")) else 0,
            legbyes=int(row["legbyes"]) if pd.notnull(row.get("legbyes")) else 0,
            wicket_type=str(row["wicket_type"]) if pd.notnull(row.get("wicket_type")) else None,
            player_dismissed=str(row["player_dismissed"]) if pd.notnull(row.get("player_dismissed")) else None,
        ))
    db.bulk_save_objects(raw_records)
    db.commit()

    # 2️⃣ Deduplication & Initial Cleaning
    initial_len = len(df)
    df_clean = df.drop_duplicates()
    duplicates_removed = initial_len - len(df_clean)

    missing_values_fixed = df_clean.isnull().sum().sum()
    df_clean["runs_off_bat"] = df_clean["runs_off_bat"].fillna(0).astype(int)
    df_clean["extras"] = df_clean["extras"].fillna(0).astype(int)

    # 3️⃣ Column Transformations & Mapping
    # Rename 'striker' -> 'batsman' if present
    if "striker" in df_clean.columns:
        df_clean["batsman"] = df_clean["striker"]
    elif "batsman" not in df_clean.columns:
        df_clean["batsman"] = "Unknown"

    df_clean["bowler"] = df_clean["bowler"].fillna("Unknown").astype(str)

    # Calculate total_runs
    df_clean["total_runs"] = df_clean["runs_off_bat"] + df_clean["extras"]

    # Create is_boundary (1 if runs_off_bat is 4 or 6, else 0)
    df_clean["is_boundary"] = df_clean["runs_off_bat"].isin([4, 6]).astype(int)

    # Create is_dot_ball (1 if total_runs == 0)
    df_clean["is_dot_ball"] = (df_clean["total_runs"] == 0).astype(int)

    # Create is_wicket (1 if wicket_type is not null)
    if "wicket_type" in df_clean.columns:
        df_clean["is_wicket"] = df_clean["wicket_type"].notnull().astype(int)
    else:
        df_clean["is_wicket"] = 0

    # Extract over and ball_number from 'ball' column
    # Example: 0.1 -> over 1, ball_number 1 | 15.4 -> over 16, ball_number 4
    ball_float = df_clean["ball"].astype(float)
    df_clean["over"] = ball_float.apply(lambda b: int(np.floor(b)) + 1)
    df_clean["ball_number"] = ball_float.apply(lambda b: int(round((b - np.floor(b)) * 10)))

    # Create over_phase
    def get_over_phase(over_num: int) -> str:
        if 1 <= over_num <= 6:
            return "Powerplay"
        elif 7 <= over_num <= 15:
            return "Middle"
        else:
            return "Death"

    df_clean["over_phase"] = df_clean["over"].apply(get_over_phase)

    # Calculate strike_rate (per batsman match totals) and economy (per bowler match totals)
    batsman_stats = df_clean.groupby(["match_id", "batsman"]).agg(
        runs_scored=("runs_off_bat", "sum"),
        balls_faced=("ball", "count")
    ).reset_index()
    batsman_stats["strike_rate"] = (batsman_stats["runs_scored"] / batsman_stats["balls_faced"] * 100).round(2)

    bowler_stats = df_clean.groupby(["match_id", "bowler"]).agg(
        runs_conceded=("total_runs", "sum"),
        balls_bowled=("ball", "count")
    ).reset_index()
    bowler_stats["economy"] = (bowler_stats["runs_conceded"] / (bowler_stats["balls_bowled"] / 6.0)).round(2)

    # Merge strike_rate and economy back to delivery level
    df_clean = df_clean.merge(batsman_stats[["match_id", "batsman", "strike_rate"]], on=["match_id", "batsman"], how="left")
    df_clean = df_clean.merge(bowler_stats[["match_id", "bowler", "economy"]], on=["match_id", "bowler"], how="left")

    # 4️⃣ Populate Dimension Tables (dim_players, dim_teams, dim_venues, dim_matches)
    all_players = set(df_clean["batsman"].unique()).union(set(df_clean["bowler"].unique()))
    for player in all_players:
        if player and player != "nan":
            db.execute(text("INSERT INTO dim_players (name) VALUES (:name) ON CONFLICT (name) DO NOTHING"), {"name": player})

    all_teams = set()
    if "batting_team" in df_clean.columns:
        all_teams.update(df_clean["batting_team"].dropna().unique())
    if "bowling_team" in df_clean.columns:
        all_teams.update(df_clean["bowling_team"].dropna().unique())
    for team in all_teams:
        if team:
            db.execute(text("INSERT INTO dim_teams (name) VALUES (:name) ON CONFLICT (name) DO NOTHING"), {"name": team})

    if "venue" in df_clean.columns:
        for venue in df_clean["venue"].dropna().unique():
            if venue:
                db.execute(text("INSERT INTO dim_venues (name) VALUES (:name) ON CONFLICT (name) DO NOTHING"), {"name": venue})

    # Populate dim_matches (unique per match_id)
    match_cols = ["match_id"]
    if "season" in df_clean.columns:
        match_cols.append("season")
    if "start_date" in df_clean.columns:
        match_cols.append("start_date")

    unique_matches = df_clean[match_cols].drop_duplicates()
    for _, mrow in unique_matches.iterrows():
        season_val = str(mrow["season"]) if "season" in mrow and pd.notnull(mrow.get("season")) else None
        start_date_val = str(mrow["start_date"]) if "start_date" in mrow and pd.notnull(mrow.get("start_date")) else None
        db.execute(
            text("INSERT INTO dim_matches (id, season, start_date) VALUES (:id, :season, :start_date) ON CONFLICT (id) DO NOTHING"),
            {"id": int(mrow["match_id"]), "season": season_val, "start_date": start_date_val}
        )

    db.commit()

    # 5️⃣ Populate clean_deliveries and fact_deliveries
    clean_records = []
    fact_records = []
    for _, row in df_clean.iterrows():
        cd = models.CleanDelivery(
            upload_id=upload_id,
            match_id=int(row["match_id"]),
            innings=int(row["innings"]),
            over=int(row["over"]),
            ball_number=int(row["ball_number"]),
            batsman=str(row["batsman"]),
            bowler=str(row["bowler"]),
            total_runs=int(row["total_runs"]),
            is_boundary=int(row["is_boundary"]),
            is_dot_ball=int(row["is_dot_ball"]),
            is_wicket=int(row["is_wicket"]),
            over_phase=str(row["over_phase"])
        )
        clean_records.append(cd)

    db.bulk_save_objects(clean_records)
    db.commit()

    # Fetch inserted clean deliveries to build fact_deliveries links
    inserted_cleans = db.query(models.CleanDelivery).filter(models.CleanDelivery.upload_id == upload_id).all()
    for cd, (_, row) in zip(inserted_cleans, df_clean.iterrows()):
        fact_records.append(models.FactDelivery(
            clean_delivery_id=cd.id,
            match_id=cd.match_id,
            innings=cd.innings,
            over=cd.over,
            ball_number=cd.ball_number,
            batsman=cd.batsman,
            bowler=cd.bowler,
            total_runs=cd.total_runs,
            is_boundary=cd.is_boundary,
            is_dot_ball=cd.is_dot_ball,
            is_wicket=cd.is_wicket,
            over_phase=cd.over_phase,
            strike_rate=float(row["strike_rate"]) if pd.notnull(row.get("strike_rate")) else None,
            economy=float(row["economy"]) if pd.notnull(row.get("economy")) else None
        ))
    db.bulk_save_objects(fact_records)
    db.commit()

    # 6️⃣ Create / Refresh SQL Analytics Views
    create_sql_views(db)

    rows_inserted = len(df_clean)
    invalid_rows = 0

    log_entry = models.ETLLog(
        upload_id=upload_id,
        step="RAW_TO_ANALYTICS_ETL",
        message=f"Transformed {rows_read} raw rows -> {rows_inserted} clean fact deliveries."
    )
    db.add(log_entry)
    db.commit()

    msg = (
        f"Inserted {len(new_match_ids)} new match(es): {new_match_ids}."
        + (f" Skipped {len(skipped_match_ids)} existing match(es): {skipped_match_ids}." if skipped_match_ids else "")
    )
    return {
        "rows_read": rows_read,
        "rows_inserted": rows_inserted,
        "duplicates_removed": duplicates_removed,
        "missing_values_fixed": int(missing_values_fixed),
        "invalid_rows_removed": invalid_rows,
        "match_ids_in_file": all_match_ids_in_file,
        "match_ids_skipped": skipped_match_ids,
        "match_ids_inserted": new_match_ids,
        "status": "completed",
        "message": msg,
    }


def create_sql_views(db: Session):
    """Create SQL views for Power BI consumption."""
    views_sql = [
        # 1. Batting Stats View
        """
        CREATE OR REPLACE VIEW vw_batting_stats AS
        SELECT
            batsman,
            COUNT(id) AS balls_faced,
            SUM(total_runs) AS total_runs,
            SUM(is_boundary) AS boundaries,
            SUM(is_dot_ball) AS dot_balls,
            ROUND(AVG(strike_rate)::decimal, 2) AS avg_strike_rate
        FROM fact_deliveries
        GROUP BY batsman;
        """,
        # 2. Bowling Stats View
        """
        CREATE OR REPLACE VIEW vw_bowling_stats AS
        SELECT
            bowler,
            COUNT(id) AS balls_bowled,
            SUM(total_runs) AS runs_conceded,
            SUM(is_wicket) AS wickets_taken,
            ROUND(AVG(economy)::decimal, 2) AS avg_economy
        FROM fact_deliveries
        GROUP BY bowler;
        """,
        # 3. Team Stats View
        """
        CREATE OR REPLACE VIEW vw_team_stats AS
        SELECT
            match_id,
            innings,
            SUM(total_runs) AS team_runs,
            SUM(is_wicket) AS wickets_lost
        FROM fact_deliveries
        GROUP BY match_id, innings;
        """,
        # 4. Match Summary View
        """
        CREATE OR REPLACE VIEW vw_match_summary AS
        SELECT
            match_id,
            COUNT(DISTINCT batsman) AS total_batsmen,
            COUNT(DISTINCT bowler) AS total_bowlers,
            SUM(total_runs) AS match_runs,
            SUM(is_wicket) AS match_wickets
        FROM fact_deliveries
        GROUP BY match_id;
        """,
        # 5. Venue Stats View
        """
        CREATE OR REPLACE VIEW vw_venue_stats AS
        SELECT
            match_id,
            SUM(total_runs) AS total_venue_runs,
            SUM(is_wicket) AS total_venue_wickets
        FROM fact_deliveries
        GROUP BY match_id;
        """
    ]

    for stmt in views_sql:
        try:
            db.execute(text(stmt))
        except Exception as e:
            logger.warning(f"View creation warning: {e}")
    db.commit()
