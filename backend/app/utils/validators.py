import io
import pandas as pd
from typing import List

# Required columns in the RAW cricket dataset
RAW_REQUIRED_COLUMNS: List[str] = [
    "match_id", "innings", "ball", "striker", "bowler", "runs_off_bat", "extras"
]

def read_csv_to_dataframe(file_bytes: bytes) -> pd.DataFrame:
    """Read raw CSV file bytes into pandas DataFrame."""
    try:
        return pd.read_csv(io.BytesIO(file_bytes))
    except Exception as e:
        raise ValueError(f"Failed to parse raw CSV file: {str(e)}")

def validate_columns(df: pd.DataFrame) -> None:
    """Validate that required raw columns exist in the uploaded CSV."""
    missing = [col for col in RAW_REQUIRED_COLUMNS if col not in df.columns]
    if missing:
        raise ValueError(f"Missing required raw columns in dataset: {', '.join(missing)}")
