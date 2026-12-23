import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import ttest_ind
from sklearn.metrics import f1_score

from src.config import FIGURES_DIR, TEST_PREDICTIONS_PATH
from src.models.statistical_models import hybrid_model


def run_significance_plot(input_path=TEST_PREDICTIONS_PATH, figures_dir=FIGURES_DIR):
    figures_dir.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path)
    hybrid_scores = []
    if_scores = []

    for seed in range(10):
        rng = np.random.default_rng(seed)
        sample = df.sample(frac=0.8, replace=True, random_state=seed).copy()
        sample["temperature"] += rng.normal(0, 0.1, len(sample))
        sample["aqi"] += rng.normal(0, 1.0, len(sample))
        hybrid_pred = hybrid_model(sample, percentile=75)
        y = sample["true_label"].astype(int)
        hybrid_scores.append(f1_score(y, hybrid_pred, zero_division=0))
        if_scores.append(f1_score(y, sample["pred_if"].astype(int), zero_division=0))

    t_stat, p_value = ttest_ind(hybrid_scores, if_scores)
    print(f"t-stat={t_stat:.4f}, p-value={p_value:.6e}")

    plt.figure()
    plt.boxplot([hybrid_scores, if_scores], tick_labels=["Hybrid", "IsolationForest"])
    plt.ylabel("F1 Score")
    plt.title(f"Statistical Significance (p={p_value:.4e})")
    plt.tight_layout()
    plt.savefig(figures_dir / "significance.png", dpi=140)
    plt.close()
    return {"t_stat": float(t_stat), "p_value": float(p_value), "hybrid": hybrid_scores, "if": if_scores}


if __name__ == "__main__":
    run_significance_plot()
