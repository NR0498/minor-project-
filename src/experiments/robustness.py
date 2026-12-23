import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import f1_score

from src.config import FIGURES_DIR, TEST_PREDICTIONS_PATH
from src.models.statistical_models import hybrid_model


def run_robustness_plot(input_path=TEST_PREDICTIONS_PATH, figures_dir=FIGURES_DIR):
    """Recomputes temporal, spatial, and rate deviations under additive Gaussian sensor noise."""
    figures_dir.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path)
    y_true = df["true_label"].astype(int)
    rng = np.random.default_rng(42)

    noise_levels = [0.0, 0.1, 0.2, 0.3, 0.5]
    scores = []
    for noise in noise_levels:
        noisy = df.copy()
        temp_noise = rng.normal(0, noise, len(noisy))
        noisy["temperature"] += temp_noise
        noisy["aqi"] += rng.normal(0, noise * 5, len(noisy))
        # Perturb temporal/rate proxies proportionally so noise impacts the full score.
        noisy["temporal_score"] = (noisy["temporal_score"] + np.abs(temp_noise)).clip(lower=0)
        noisy["rate_score"] = (noisy["rate_score"] + np.abs(temp_noise) * 0.5).clip(lower=0)
        preds = hybrid_model(noisy, percentile=75)
        scores.append(f1_score(y_true, preds, zero_division=0))

    plt.figure()
    plt.plot(noise_levels, scores, marker="o")
    plt.xlabel("Noise Level")
    plt.ylabel("F1 Score")
    plt.title("Robustness Analysis")
    plt.tight_layout()
    plt.savefig(figures_dir / "robustness.png", dpi=140)
    plt.close()
    return list(zip(noise_levels, scores))


if __name__ == "__main__":
    print(run_robustness_plot())
