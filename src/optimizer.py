import numpy as np
from sklearn.metrics import f1_score

from src.config import CONFIG, DB_PATH
from src.database import get_connection


def find_best_weights(db_path=DB_PATH, threshold: float | None = None):
    """Grid-search normalized (alpha, beta, gamma) weights against true_label using stored scores."""
    with get_connection(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT temporal_score, spatial_score, rate_score, true_label
            FROM readings
            WHERE true_label IS NOT NULL
              AND temporal_score IS NOT NULL
              AND spatial_score IS NOT NULL
              AND rate_score IS NOT NULL
            """
        )
        rows = cursor.fetchall()

    if len(rows) < 20:
        return (CONFIG["alpha"], CONFIG["beta"], CONFIG["gamma"]), 0.0

    arr = np.array(rows, dtype=float)
    dt, ds, dr, y_true = arr[:, 0], arr[:, 1], arr[:, 2], arr[:, 3].astype(int)

    if len(np.unique(y_true)) < 2:
        return (CONFIG["alpha"], CONFIG["beta"], CONFIG["gamma"]), 0.0

    best_f1 = -1.0
    best_weights = (CONFIG["alpha"], CONFIG["beta"], CONFIG["gamma"])

    for alpha in np.linspace(0.2, 0.8, 7):
        for beta in np.linspace(0.05, 0.5, 10):
            gamma = round(1.0 - alpha - beta, 4)
            if gamma <= 0:
                continue

            score = alpha * dt + beta * ds + gamma * dr
            thr = float(np.percentile(score, 85)) if threshold is None else float(threshold)
            preds = (score > thr).astype(int)
            f1 = f1_score(y_true, preds, zero_division=0)
            if f1 > best_f1:
                best_f1 = float(f1)
                best_weights = (round(float(alpha), 3), round(float(beta), 3), round(float(gamma), 3))

    return best_weights, best_f1


if __name__ == "__main__":
    weights, score = find_best_weights()
    print(f"Best weights (alpha, beta, gamma): {weights} | F1={score:.4f}")
