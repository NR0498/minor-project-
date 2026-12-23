import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import f1_score

from src.config import FIGURES_DIR, TEST_PREDICTIONS_PATH
from src.models.statistical_models import hybrid_model


def run_sensitivity_plot(input_path=TEST_PREDICTIONS_PATH, figures_dir=FIGURES_DIR):
    figures_dir.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path)
    y_true = df["true_label"].astype(int)

    alphas = np.linspace(0.3, 0.7, 5)
    betas = np.linspace(0.1, 0.4, 5)
    results = []
    for alpha in alphas:
        for beta in betas:
            gamma = 1.0 - (alpha + beta)
            if gamma <= 0:
                continue
            preds = hybrid_model(df, alpha=alpha, beta=beta, gamma=gamma, percentile=75)
            f1 = f1_score(y_true, preds, zero_division=0)
            results.append([alpha, beta, gamma, f1])

    df_res = pd.DataFrame(results, columns=["alpha", "beta", "gamma", "f1"])
    pivot = df_res.pivot(index="alpha", columns="beta", values="f1")

    plt.figure()
    plt.imshow(pivot, aspect="auto")
    plt.colorbar(label="F1 Score")
    plt.xticks(range(len(pivot.columns)), np.round(pivot.columns, 2))
    plt.yticks(range(len(pivot.index)), np.round(pivot.index, 2))
    plt.xlabel("Beta (Spatial)")
    plt.ylabel("Alpha (Temporal)")
    plt.title("Sensitivity Analysis")
    plt.tight_layout()
    plt.savefig(figures_dir / "sensitivity_heatmap.png", dpi=140)
    plt.close()
    return df_res


if __name__ == "__main__":
    print(run_sensitivity_plot())
