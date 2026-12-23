import numpy as np
import pandas as pd

from src.config import PROCESSED_DIR, UCI_RAW_PATH


def preprocess_uci(input_path=UCI_RAW_PATH, output_path=PROCESSED_DIR / "uci_processed.csv"):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path, sep=";", decimal=",")
    df = df.dropna(axis=1, how="all")
    df.replace(-200, np.nan, inplace=True)
    df = df.dropna()

    df["Time"] = df["Time"].astype(str).str.replace(".", ":", regex=False)
    df["timestamp"] = pd.to_datetime(
        df["Date"] + " " + df["Time"],
        format="%d/%m/%Y %H:%M:%S",
        errors="coerce",
    )
    df = df.dropna(subset=["timestamp"]).sort_values("timestamp").reset_index(drop=True)

    rng = np.random.default_rng(42)
    df["temperature"] = df["T"]
    df["humidity"] = df["RH"]
    df["aqi"] = df["NO2(GT)"]  # NO2 used as AQI proxy
    df["node_id"] = rng.integers(1, 21, len(df))
    df["latitude"] = rng.uniform(12.9, 13.1, len(df))
    df["longitude"] = rng.uniform(80.1, 80.3, len(df))

    df["temporal_score"] = (df["temperature"] - df["temperature"].rolling(5, min_periods=1).mean()).abs()
    df["rate_score"] = df["temperature"].diff().abs().fillna(0)
    df["spatial_score"] = 0.0
    df["anomaly_score"] = 0.5 * df["temporal_score"] + 0.3 * df["spatial_score"] + 0.2 * df["rate_score"]

    threshold = df["anomaly_score"].mean() + df["anomaly_score"].std()
    df["true_label"] = (df["anomaly_score"] > threshold).astype(int)
    df["id"] = range(1, len(df) + 1)
    df["confidence"] = df["anomaly_score"] / (df["anomaly_score"].max() + 1e-6)
    df["anomaly_flag"] = df["true_label"]
    df["ml_flag"] = 0

    cols = [
        "id", "node_id", "temperature", "humidity", "aqi",
        "latitude", "longitude", "temporal_score", "spatial_score",
        "rate_score", "anomaly_score", "confidence", "anomaly_flag",
        "ml_flag", "true_label", "timestamp",
    ]
    df[cols].to_csv(output_path, index=False)
    print(f"Saved {len(df)} UCI rows -> {output_path}")


if __name__ == "__main__":
    preprocess_uci()
