import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from src.config import MEGA_DATASET_PATH, TEST_PREDICTIONS_PATH
from src.models.ml_models import (
    fit_scaler,
    predict_isolation_forest,
    predict_lof,
    predict_svm,
    train_isolation_forest,
    train_lof,
    train_svm,
    transform_scaler,
)
from src.models.statistical_models import (
    combined_model,
    hybrid_model,
    hybrid_scores,
    spatial_model,
    temporal_model,
)


def run_training(input_path=MEGA_DATASET_PATH, output_path=TEST_PREDICTIONS_PATH):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path).dropna().copy()
    print(f"Original dataset: {df.shape}")

    if len(df) > 100000:
        df = df.sample(n=100000, random_state=42)

    df_0 = df[df["true_label"] == 0]
    df_1 = df[df["true_label"] == 1]
    df_0 = df_0.sample(min(len(df_0), len(df_1) * 2), random_state=42)
    df = pd.concat([df_0, df_1]).sample(frac=1, random_state=42)

    rng = np.random.default_rng(42)
    df["temperature"] += rng.normal(0, 0.2, len(df))
    df["humidity"] += rng.normal(0, 1.0, len(df))
    df["aqi"] += rng.normal(0, 2.0, len(df))

    df["temp_humidity"] = df["temperature"] * df["humidity"]
    df["aqi_rate"] = df["aqi"] * df["rate_score"]
    df["temp_rate"] = df["temperature"] * df["rate_score"]

    features = [
        "temperature",
        "humidity",
        "aqi",
        "temporal_score",
        "rate_score",
        "temp_humidity",
        "aqi_rate",
        "temp_rate",
    ]
    x = df[features].values
    y = df["true_label"]

    x_train, x_test, _, _, _, df_test = train_test_split(x, y, df, test_size=0.3, random_state=42)
    scaler, x_train_scaled = fit_scaler(x_train)
    x_test_scaled = transform_scaler(scaler, x_test)

    iso_model = train_isolation_forest(x_train_scaled)
    svm_model = train_svm(x_train_scaled)
    lof_model = train_lof(x_train_scaled)

    df_test = df_test.copy()
    df_test["pred_if"] = predict_isolation_forest(iso_model, x_test_scaled)
    df_test["pred_svm"] = predict_svm(svm_model, x_test_scaled)
    df_test["pred_lof"] = predict_lof(lof_model, x_test_scaled)
    df_test["pred_temporal"] = temporal_model(df_test)
    df_test["pred_spatial"] = spatial_model(df_test)
    df_test["pred_combined"] = combined_model(df_test)
    df_test["pred_hybrid"] = hybrid_model(df_test)
    df_test["hybrid_score_z"] = hybrid_scores(df_test)

    df_test.to_csv(output_path, index=False)
    print(f"Saved test predictions ({len(df_test)} rows) -> {output_path}")
    return df_test


if __name__ == "__main__":
    run_training()
