"""Preprocess the India weather & air quality dataset into the unified project schema.

Note: The original pipeline used `dew_point_c` as the `temperature` proxy and
derived pseudo-labels from `anomaly_score > mean + std`. That behavior is
documented in docs/REPO_AUDIT.md. Here rolling/diff operations are properly
grouped by city so boundaries between cities do not leak into features.
"""

import pandas as pd

from src.config import INDIA_RAW_PATH, PROCESSED_DIR


def preprocess_india(input_path=INDIA_RAW_PATH, output_path=PROCESSED_DIR / "india_processed.csv"):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path).dropna().copy()

    df["temperature"] = df["dew_point_c"]
    df["humidity"] = df["humidity_percent"]
    df["aqi"] = df["us_aqi"]
    df["node_id"] = df["city"].astype("category").cat.codes
    df["timestamp"] = pd.to_datetime(df["datetime"])
    df = df.sort_values(["node_id", "timestamp"]).reset_index(drop=True)

    grouped_temp = df.groupby("node_id")["temperature"]
    rolling_mean = grouped_temp.rolling(5, min_periods=1).mean().reset_index(level=0, drop=True)
    df["temporal_score"] = (df["temperature"] - rolling_mean).abs().fillna(0)
    df["rate_score"] = grouped_temp.diff().abs().fillna(0)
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
    print(f"Saved {len(df)} India rows -> {output_path}")


if __name__ == "__main__":
    preprocess_india()
