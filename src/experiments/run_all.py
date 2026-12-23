from src.experiments.ablation import run_ablation_plot
from src.experiments.robustness import run_robustness_plot
from src.experiments.sensitivity import run_sensitivity_plot
from src.experiments.significance import run_significance_plot


def main():
    print("=== Ablation Study ===")
    run_ablation_plot()
    print("\n=== Sensitivity Analysis ===")
    print(run_sensitivity_plot().sort_values("f1", ascending=False).head(5).to_string(index=False))
    print("\n=== Robustness Analysis ===")
    for noise, f1 in run_robustness_plot():
        print(f"Noise={noise:.2f} -> F1={f1:.4f}")
    print("\n=== Statistical Significance ===")
    run_significance_plot()
    print("\nAll experiments complete.")


if __name__ == "__main__":
    main()
