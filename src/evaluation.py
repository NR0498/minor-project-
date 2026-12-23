import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (
    ConfusionMatrixDisplay,
    accuracy_score,
    auc,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_curve,
)

from src.config import FIGURES_DIR, METRICS_PATH, TEST_PREDICTIONS_PATH


def evaluate_predictions(y_true, y_pred) -> dict:
    return {
        "precision": precision_score(y_true, y_pred, zero_division=0),
        "recall": recall_score(y_true, y_pred, zero_division=0),
        "f1": f1_score(y_true, y_pred, zero_division=0),
        "accuracy": accuracy_score(y_true, y_pred),
    }


def evaluate_all_models(df: pd.DataFrame) -> dict:
    y_true = df["true_label"].astype(int)
    model_cols = {
        "Temporal": "pred_temporal",
        "Spatial": "pred_spatial",
        "Temp+Spatial": "pred_combined",
        "Hybrid": "pred_hybrid",
        "IsolationForest": "pred_if",
        "LOF": "pred_lof",
        "SVM": "pred_svm",
    }
    return {
        name: evaluate_predictions(y_true, df[col].astype(int))
        for name, col in model_cols.items()
        if col in df.columns
    }


def run_evaluation(input_path=TEST_PREDICTIONS_PATH, output_csv=METRICS_PATH, figures_dir=FIGURES_DIR):
    figures_dir.mkdir(parents=True, exist_ok=True)
    output_csv.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(input_path)
    if df.empty:
        raise ValueError("Test prediction dataset is empty.")

    y_true = df["true_label"].astype(int)
    results = evaluate_all_models(df)
    metrics_df = pd.DataFrame(results).T.reset_index().rename(columns={"index": "Model"})
    metrics_df.to_csv(output_csv, index=False)
    print(metrics_df.to_string(index=False))

    model_cols = {
        "Temporal": "pred_temporal",
        "Spatial": "pred_spatial",
        "Temp+Spatial": "pred_combined",
        "Hybrid": "pred_hybrid",
        "IsolationForest": "pred_if",
        "LOF": "pred_lof",
        "SVM": "pred_svm",
    }
    models = {k: df[v].astype(int) for k, v in model_cols.items() if v in df.columns}

    metrics_df.set_index("Model")[["precision", "recall", "f1"]].plot(kind="bar")
    plt.title("Model Comparison (Precision / Recall / F1)")
    plt.xticks(rotation=30)
    plt.tight_layout()
    plt.savefig(figures_dir / "model_comparison.png", dpi=140)
    plt.close()

    plt.figure()
    for name, preds in models.items():
        if len(np.unique(y_true)) > 1:
            fpr, tpr, _ = roc_curve(y_true, preds)
            plt.plot(fpr, tpr, label=f"{name} (AUC={auc(fpr, tpr):.2f})")
    plt.plot([0, 1], [0, 1], linestyle="--")
    plt.legend()
    plt.title("ROC Curve (All Models)")
    plt.tight_layout()
    plt.savefig(figures_dir / "roc_all_models.png", dpi=140)
    plt.close()

    plt.figure()
    for name, preds in models.items():
        precision, recall, _ = precision_recall_curve(y_true, preds)
        plt.plot(recall, precision, label=name)
    plt.legend()
    plt.title("Precision-Recall Curve")
    plt.tight_layout()
    plt.savefig(figures_dir / "pr_curve.png", dpi=140)
    plt.close()

    for name, preds in models.items():
        if len(np.unique(y_true)) > 1:
            cm = confusion_matrix(y_true, preds)
            ConfusionMatrixDisplay(cm).plot()
            plt.title(f"Confusion Matrix - {name}")
            plt.tight_layout()
            plt.savefig(figures_dir / f"cm_{name}.png", dpi=140)
            plt.close()

    return metrics_df


if __name__ == "__main__":
    run_evaluation()
