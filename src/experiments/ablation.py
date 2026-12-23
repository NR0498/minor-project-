import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.metrics import f1_score

from src.config import FIGURES_DIR, TEST_PREDICTIONS_PATH


def run_ablation_plot(input_path=TEST_PREDICTIONS_PATH, figures_dir=FIGURES_DIR):
    figures_dir.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path)
    y_true = df["true_label"].astype(int)
    models = {
        "Temporal": df["pred_temporal"],
        "Spatial": df["pred_spatial"],
        "Temp+Spatial": df["pred_combined"],
        "Hybrid": df["pred_hybrid"],
    }
    results = {k: f1_score(y_true, v, zero_division=0) for k, v in models.items()}
    df_res = pd.DataFrame({"Model": list(results.keys()), "F1": list(results.values())})
    print(df_res.to_string(index=False))

    plt.figure()
    plt.bar(df_res["Model"], df_res["F1"])
    plt.title("Ablation Study (Component Contribution)")
    plt.ylabel("F1 Score")
    plt.xticks(rotation=30)
    plt.tight_layout()
    plt.savefig(figures_dir / "ablation_study.png", dpi=140)
    plt.close()
    return df_res


if __name__ == "__main__":
    run_ablation_plot()
