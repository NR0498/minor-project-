import pandas as pd
from sklearn.preprocessing import StandardScaler

from src.config import DB_PATH
from src.database import get_connection


def load_data_from_db(db_path=DB_PATH) -> pd.DataFrame:
    with get_connection(db_path) as conn:
        return pd.read_sql("SELECT * FROM readings", conn)


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.dropna().copy()
    return df[
        (df["temperature"] > -10)
        & (df["temperature"] < 60)
        & (df["humidity"] >= 0)
        & (df["humidity"] <= 100)
        & (df["aqi"] >= 0)
        & (df["aqi"] <= 500)
    ]


def process_timestamp(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    return df.sort_values(by=["node_id", "timestamp"])


def add_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["rate_score"] = df.groupby("node_id")["temperature"].diff().abs().fillna(0)
    df["temp_rolling_mean"] = (
        df.groupby("node_id")["temperature"]
        .rolling(window=5, min_periods=1)
        .mean()
        .reset_index(level=0, drop=True)
    )
    return df


def normalize_features(df: pd.DataFrame, feature_cols: list[str]):
    scaler = StandardScaler()
    df_scaled = df.copy()
    df_scaled[feature_cols] = scaler.fit_transform(df[feature_cols])
    return df_scaled, scaler


def standardize_schema(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    required_cols = [
        "node_id",
        "timestamp",
        "temperature",
        "humidity",
        "aqi",
        "latitude",
        "longitude",
        "temporal_score",
        "spatial_score",
        "rate_score",
        "anomaly_score",
        "anomaly_flag",
        "true_label",
    ]
    for col in required_cols:
        if col not in df.columns:
            df[col] = 0
    return df[required_cols]


def preprocess_pipeline(df: pd.DataFrame, normalize: bool = False):
    df = clean_data(df)
    df = process_timestamp(df)
    df = add_features(df)
    df = standardize_schema(df)
    if normalize:
        return normalize_features(df, ["temperature", "humidity", "aqi"])
    return df
