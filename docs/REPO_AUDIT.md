# Paper & Repository Technical Audit

**Paper:** *Hybrid Spatio-Temporal Anomaly Detection in IoT Sensor Networks Using Edge Intelligence*  
**Authors:** Nayan Raj, Rishav Tandon, and Dr. R. Subash (SRM Institute of Science and Technology, Kattankulathur, India)

## 1. Core Research Architecture

The paper proposes a lightweight, interpretable anomaly detection score for distributed IoT sensor networks:

- **Temporal Deviation:** $D_T = |x_t - \mu|$
- **Spatial Deviation ($k$-NN):** $D_S = \frac{1}{k}\sum_{i=1}^k |x_t - x_i|$
- **Rate of Change:** $D_R = |x_t - x_{t-1}|$
- **Hybrid Score:** $\text{Score} = \alpha D_T + \beta D_S + \gamma D_R$

Flagged as anomalous when $\text{Score} > \text{threshold}$.

## 2. Dataset Lineage (Exact Counts Verified)

| Stage | File | Rows | Notes |
| --- | --- | ---: | --- |
| Live simulated IoT DB | `data/database.db` | 1,053 | 20 nodes around Chennai (lat 12.9–13.1, lon 80.1–80.3), Apr 5 2026 |
| Exported simulation CSV | `data/processed/dataset_standard.csv` | 1,053 | Exact snapshot of `database.db` |
| Raw UCI Air Quality | `data/raw/AirQualityUCI.csv` | 9,471 | Semicolon-delimited, `-200` missing markers |
| Processed UCI | `data/processed/uci_processed.csv` | 827 | Complete rows after dropping missing values |
| Combined Sim + UCI | `data/processed/combined_dataset.csv` | 1,880 | `1,053 + 827` |
| Raw India Air Quality | `data/raw/india_weather_air_quality.csv` | 842,160 | ~170 MB (gitignored locally) |
| Processed India | `data/processed/india_processed.csv` | 842,158 | ~117 MB (gitignored locally) |
| Mega dataset | `data/processed/mega_dataset.csv` | 844,038 | `1,880 + 842,158` (~116 MB, gitignored locally) |
| Evaluation split | `data/results/test_with_predictions.csv` | 10,525 | 7,060 normal / 3,465 anomaly (351 sim/UCI, 10,174 India) |

## 3. Codebase Cleanup Performed

- Extracted exact pinned versions from the original virtualenv into `requirements.txt` and removed the committed 667 MB Windows `venv/` (23,492 files) from the workspace.
- Added `.gitignore` for `venv/`, `__pycache__/`, `node_modules/`, `dist/`, `.env`, and >50 MB raw/processed datasets.
- Removed empty stub files (`__init__.py`, `main.py`, `routes.py`, empty `experiments/`) and obsolete/broken scratch scripts (`anomaly.py`, `test1.py`, `test_optimizer.py`, `db_test.py`, `export.py`, `export_dataset.py`, `labeling.py`, `logger.py`, `split.py`, `stats.py`, `sens_analy.py`, `cross_domain.py`, `cross_domain_experiments.py`, `run_experiments.py`).
- Consolidated duplicate PNGs from root and `images/` into `paper/figures/`, PDF into `paper/`, datasets into `data/`, and Python pipeline into `src/` (with legacy Streamlit dashboard preserved in `legacy_streamlit/app.py`).

## 4. Bugs Fixed in `src/`

1. **`backend.py` silent weight overwrite:** Previously executed `find_best_weights()` on every `/data` POST request, overwriting custom weights sent via `/update_simulation`. Now opt-in via `auto_optimize=False` and explicit `POST /optimize_weights`. Added Pydantic validation, CORS, `/health`, and `/readings`.
2. **`optimizer.py` flawed objective:** Previously set `DS = DT` as a placeholder and evaluated predictions against `anomaly_flag` instead of `true_label`. Now evaluates stored `(temporal_score, spatial_score, rate_score)` against `true_label` using F1 score.
3. **`anomaly_engine.py` redundant DB connections:** Consolidated 3–4 separate SQLite open/close cycles per reading into a single connection and added configurable `history_window` and `neighbors_k`.
4. **`spatial_model.py` distance metric:** Upgraded planar Euclidean distance on degrees to Haversine great-circle distance in km.
5. **`india_preprocessing.py` cross-city leakage:** Grouped rolling mean and diff by `node_id` (city) so city transitions no longer contaminate temporal/rate scores.
6. **`ml_models.py` novelty detection:** Added `train_lof(..., novelty=True)` so `LocalOutlierFactor` fits on `X_train` instead of fitting directly on `X_test`.
7. **`experiments/robustness.py` static score bug:** Previously perturbed `temperature` and `aqi` without perturbing `temporal_score` and `rate_score`, yielding a near-flat F1 curve (~0.796). Now propagates noise perturbations into temporal/rate scores.
8. **Headless plotting:** Switched Matplotlib backend to `Agg` and replaced blocking `plt.show()` calls with `plt.close()`.

## 5. Research & Paper Discrepancies (Documented Honestly)

These findings are important context when interpreting the benchmark results in `data/results/metrics_all_models.csv`:

1. **Table 2 vs `metrics_all_models.csv`:** Hybrid matches closely (`F1 = 0.6067` vs paper `0.61`, `Acc = 0.8115` vs `0.81`, `P = 0.9690` vs `0.97`, `R = 0.4416` vs `0.44`), and the confusion matrix (`TP=1530, TN=7011, FP=49, FN=1935`) matches Fig. 2 identically. Minor differences exist in baseline rows (e.g., Temporal Precision is `0.9977` in CSV vs `0.85` in Table 2).
2. **Pseudo-labeling circularity:** Both `india_preprocessing.py` and `uci_preprocessing.py` define `true_label = (anomaly_score > mean + std)` with `spatial_score = 0`. This favors temporal/rate models and explains why Spatial precision (`0.3012`) trails Temporal precision (`0.9977`).
3. **Dew point proxy:** `india_preprocessing.py` maps `temperature = dew_point_c` because ambient air temperature was absent from the CSV schema.
4. **Offline spatial approximation:** `models/statistical_models.py` approximates spatial deviation offline as per-node AQI deviation from that node's mean rather than true $k$-NN neighbor temperature deviation (which IS used in the real-time edge engine and the interactive dashboard simulator).
5. **Binary ROC/PR curves:** `evaluation.py` originally passed binary `{0,1}` predictions to `roc_curve` and `precision_recall_curve`, producing piecewise-linear 2-segment curves in Fig. 3. Real continuous-score evaluation should be preferred in future iterations.
6. **Legacy `combined_model`:** Sums `temporal_score + rate_score` (labeled `Temp+Spatial` in the saved CSV/paper artifacts).
7. **Git history note:** `venv/` and the >100 MB CSVs are still recorded in the existing Git commit `c05f4ae7`. To untrack them before pushing to GitHub, run:
   ```bash
   git rm -r --cached venv data/raw/india_weather_air_quality.csv data/processed/india_processed.csv data/processed/mega_dataset.csv
   ```
