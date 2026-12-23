# 📡 Hybrid Spatio-Temporal Anomaly Detection in IoT Sensor Networks

[![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)](requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.135.2-009688?logo=fastapi&logoColor=white)](src/backend.py)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=111827)](dashboard/package.json)
[![Vite](https://img.shields.io/badge/Vite-6.0.7-646CFF?logo=vite&logoColor=white)](dashboard/package.json)
[![Paper PDF](https://img.shields.io/badge/Paper-PDF-b31b1b)](paper/Hybrid_Spatio_Temporal_Anomaly_Detection_in_IoT_Sensor_Networks_Using_Edge_Intelligence.pdf)

> **Lightweight, explainable edge intelligence for detecting anomalies in distributed environmental IoT sensor networks — with a FastAPI/SQLite backend, reproducible ML evaluation pipeline, and a zero-backend interactive web dashboard.**

![Interactive EdgeIoT Anomaly Lab Dashboard — Overview](docs/screenshots/dashboard_overview.png)

*Need the quick answers first?*
- **Does this solve my problem?** Yes, if you monitor distributed sensor streams (temperature, humidity, AQI) and want interpretable real-time anomaly alerts instead of opaque thresholds or heavy cloud models.
- **Can I run or showcase it right away?** Yes — the static React showcase in [`dashboard/`](dashboard/) runs 100% client-side with built-in live simulation and a replay of 1,053 recorded sensor readings.
- **Who made this?** Nayan Raj, Rishav Tandon, and Dr. R. Subash (SRM Institute of Science and Technology, Kattankulathur, India).
- **How can I learn more?** Read the [research paper PDF](paper/Hybrid_Spatio_Temporal_Anomaly_Detection_in_IoT_Sensor_Networks_Using_Edge_Intelligence.pdf) or the honest technical review in [`docs/REPO_AUDIT.md`](docs/REPO_AUDIT.md).

---

## 🌟 Highlights

- **Interpretable Hybrid Score** — Combines temporal drift ($D_T$), Haversine $k$-NN spatial divergence ($D_S$), and rate-of-change spikes ($D_R$) into one transparent weighted score.
- **Edge-Friendly Speed** — Paper-reported hybrid rule scoring takes **8 ms** per reading (**16 ms** including the Isolation Forest baseline).
- **Interactive Virtual Showcase** — 5-tab static web app (`dashboard/`) featuring a live 20-node sensor mesh, fault injection, DB replay, interactive benchmarks, correlation heatmap, and use-case presets.
- **Zero-Config Deployment Ready** — Root [`vercel.json`](vercel.json) builds `dashboard/dist` directly for static hosting on Vercel (or any static host).
- **Multi-Source Evaluation** — Evaluated across a balanced **10,525-row** test split drawn from **844,038** unified simulated, UCI Air Quality, and India weather/AQI records.
- **Transparent Documentation** — Discrepancies between the paper tables, offline pseudo-labels, and original scripts are openly documented in [`docs/REPO_AUDIT.md`](docs/REPO_AUDIT.md).

---

## ℹ️ Overview: Problem & Solution

Distributed IoT sensor networks suffer from **regional environmental shifts** (heatwaves, smoke plumes), **localized faults** (microclimate pockets, failing probes), and **spoofed or corrupted packets**. Simple fixed thresholds miss context, while black-box ML models make it hard to tell *why* an alert fired.

This project fuses three complementary statistical signals with an optional Isolation Forest cross-check:

- **Temporal Deviation ($D_T$):** $|x_t - \mu|$ — catches sustained shifts away from a node's sliding historical mean.
- **Spatial Deviation ($D_S$):** $\frac{1}{k}\sum_{i=1}^{k} |x_t - x_i|$ — compares each reading to its $k$ nearest geographic neighbors via Haversine distance.
- **Rate of Change ($D_R$):** $|x_t - x_{t-1}|$ — spots abrupt jumps, dropouts, or hardware oscillation instantly.
- **Final Score:** $\text{Score} = \alpha D_T + \beta D_S + \gamma D_R$ — flagged when $\text{Score} > \text{threshold}$, attributing each alert to its dominant driver.

### Feature Status

| Capability | Status | Where It Lives |
| --- | --- | --- |
| Weighted hybrid scorer ($D_T, D_S, D_R$) with Haversine $k$-NN | **Implemented** | [`src/anomaly_engine.py`](src/anomaly_engine.py), [`src/spatial_model.py`](src/spatial_model.py) |
| FastAPI ingestion API, CORS, Pydantic validation & SQLite storage | **Implemented** | [`src/backend.py`](src/backend.py), [`src/database.py`](src/database.py) |
| 20-node synthetic sensor stream simulator | **Implemented** | [`src/simulation.py`](src/simulation.py) |
| Static interactive web dashboard (live sim, DB replay, charts, audit) | **Implemented** | [`dashboard/`](dashboard/) |
| Legacy Streamlit dashboard | **Implemented** | [`legacy_streamlit/app.py`](legacy_streamlit/app.py) |
| Offline ML baselines (Isolation Forest, One-Class SVM, LOF) & ablations | **Experimental / Research** | [`src/train_pipeline.py`](src/train_pipeline.py), [`src/evaluation.py`](src/evaluation.py), [`src/experiments/`](src/experiments/) |
| Explicit weight optimization endpoint (`POST /optimize_weights`) | **Experimental** | [`src/optimizer.py`](src/optimizer.py) |
| Automated unit/integration test suite (`pytest` / Vitest) | **Planned** | Not yet added |
| Real embedded hardware, LSTM/GNN models, RL thresholds & federated learning | **Planned (Future Work)** | Paper Section 16 |

---

## 🏗️ High-Level Architecture & Workflow

```mermaid
flowchart LR
    S["20 Distributed IoT Nodes<br/>(Temp · Humidity · AQI · Lat/Lon)"] --> A["FastAPI Backend<br/>(src/backend.py)"]
    A --> K["Haversine k-NN Registry<br/>(src/spatial_model.py)"]
    A --> D[("SQLite History<br/>(data/database.db)")]
    K --> E["Hybrid Scoring Engine<br/>DT · DS · DR (8 ms)"]
    D --> E
    A --> M["Isolation Forest Baseline<br/>(src/ml_model.py · 8 ms)"]
    E --> F["Score = αDT + βDS + γDR<br/>Flag & Driver Attribution"]
    M --> D
    F --> D
    D --> V["Dashboards<br/>React SPA · Streamlit"]
    F -. "Exported JSON / CSV" .-> V
```

### Offline ML & Evaluation Pipeline

```mermaid
flowchart LR
    R1["Simulated DB<br/>(1,053 rows)"] --> C1["combined_dataset.csv<br/>(1,880 rows)"]
    R2["AirQualityUCI.csv<br/>(9,471 → 827 rows)"] --> C1
    R3["india_weather_air_quality.csv<br/>(842,160 → 842,158 rows)"] --> M["mega_dataset.csv<br/>(844,038 rows)"]
    C1 --> M
    M --> T["train_pipeline.py<br/>Sample 100K → 2:1 balance → 70/30 split"]
    T --> P["test_with_predictions.csv<br/>(10,525 rows)"]
    P --> EV["evaluation.py & src/experiments/<br/>metrics_all_models.csv + PNGs"]
    P -. "Precomputed JSON" .-> UI["dashboard/public/data/"]
```

### Processing Time per Request (Paper Table 3)

| Component | Time (ms) | Share |
| --- | ---: | ---: |
| Temporal Computation ($D_T$) | 2 | 12.5% |
| Spatial Computation ($D_S$, $k$-NN) | 5 | 31.25% |
| Rate Computation ($D_R$) | 1 | 6.25% |
| ML Prediction (Isolation Forest) | 8 | 50.0% |
| **Total Processing Time** | **16** | **100%** |

---

## 🧰 Technology Stack

- **Interactive Showcase (`dashboard/`):** React `^18.3.1`, TypeScript `^5.7.2`, Vite `^6.0.7`, Tailwind CSS `^3.4.17`, Recharts `^2.15.0`, Lucide React `^0.469.0`.
- **Edge Backend & Simulator (`src/`):** Python 3, FastAPI `0.135.2`, Uvicorn `0.42.0`, Pydantic `2.12.5`, Requests `2.33.0`, SQLite (`sqlite3`).
- **ML, Analysis & Legacy UI:** NumPy `2.2.6`, Pandas `2.3.3`, scikit-learn `1.7.2`, SciPy `1.15.3`, Matplotlib `3.10.8`, Plotly `6.6.0`, Streamlit `1.55.0`.
- **Hosting Config:** Vercel static deployment via [`vercel.json`](vercel.json) and [`dashboard/vercel.json`](dashboard/vercel.json).

---

## ⬇️ Prerequisites & Installation

### Option A — Interactive Web Dashboard (Recommended for Quick Demo)

- **Prerequisites:** Node.js (tested with Node 22) and `npm`.

```bash
git clone https://github.com/NR0498/minor-project-.git
cd minor-project-
npm --prefix dashboard install
```

### Option B — Python Edge Backend & Research Pipeline

- **Prerequisites:** Python 3.10+ (versions pinned in [`requirements.txt`](requirements.txt) were exported from the original Python 3.10 environment).

```bash
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

> **Note on large datasets:** Both large dataset folders — `data/raw/` (~171 MB) and `data/processed/` (~232 MB) — are excluded by [`.gitignore`](.gitignore) so the repo stays lightweight and within GitHub's 100 MB file limit. The dashboard and evaluation scripts run without them using the included `data/database.db` (~140 KB) and `data/results/test_with_predictions.csv` (~2.5 MB).

---

## 🗂️ Datasets Used

| Dataset | Local Path | Coverage / Size | Source Link |
| --- | --- | --- | --- |
| **UCI Air Quality Dataset** | `data/raw/AirQualityUCI.csv` → `data/processed/uci_processed.csv` | 9,471 raw rows → 827 complete rows (~767 KB raw) | [UCI ML Repository (ID 360)](https://archive.ics.uci.edu/dataset/360/air+quality) ([legacy link from paper](https://archive.ics.uci.edu/ml/datasets/Air+Quality)) |
| **India Weather & Air Quality** | `data/raw/india_weather_air_quality.csv` → `data/processed/india_processed.csv` | 29 Indian cities, hourly `2022-08-05` to `2025-11-26`, 842,160 raw rows (~170 MB raw, gitignored) | *Exact upstream URL not recorded in this repo or paper PDF — add your original download link here (e.g., Kaggle/Open-Meteo).* |
| **Simulated 20-Node IoT Network** | [`data/database.db`](data/database.db) → `data/processed/dataset_standard.csv` | 20 nodes (Chennai lat/lon grid), 1,053 rows (~140 KB) | Generated locally by [`src/simulation.py`](src/simulation.py) |
| **Unified & Evaluation Splits** | `data/processed/mega_dataset.csv` · [`data/results/test_with_predictions.csv`](data/results/test_with_predictions.csv) | 844,038 unified rows (gitignored) → 10,525 balanced test rows (~2.5 MB) | Produced by [`src/train_pipeline.py`](src/train_pipeline.py) |

*Domain reference cited in the paper:* [U.S. EPA — Air Quality Index (AQI) Basics](https://www.epa.gov/aqi).

---

## 🚀 Usage

### 1. Run the Interactive Dashboard

```bash
npm --prefix dashboard run dev
```

Build the deployable static bundle into `dashboard/dist/`:

```bash
npm --prefix dashboard run build
npm --prefix dashboard run preview
```

**Deploy to Vercel:** Import the repository into Vercel (root [`vercel.json`](vercel.json) automatically installs, builds `dashboard/dist`, and configures SPA routing), or deploy via the Vercel CLI after authenticating with `vercel login`:

```bash
vercel --prod
```

### 2. Run the Live Edge API + 20-Node Simulator

Start the FastAPI backend in one terminal:

```bash
uvicorn src.backend:app --reload
```

Stream 20 simulated sensor nodes in a second terminal:

```bash
python -m src.simulation --url http://127.0.0.1:8000/data --interval 5 --nodes 20
```

Quick API checks (while running):

```bash
curl http://127.0.0.1:8000/health
curl http://127.0.0.1:8000/get_simulation
curl -X POST http://127.0.0.1:8000/optimize_weights
```

### 3. Reproduce Evaluation & Experiment Plots

```bash
# Recompute metrics & core plots from data/results/test_with_predictions.csv
python -m src.evaluation

# Run ablation, sensitivity, robustness, and significance experiments
python -m src.experiments.run_all

# Optional: run full retraining (requires data/processed/mega_dataset.csv locally)
python -m src.train_pipeline
```

### 4. Launch the Legacy Streamlit Dashboard

```bash
streamlit run legacy_streamlit/app.py
```

---

## 📁 Project Structure

```text
.
├── dashboard/                     # Static React + Vite + TypeScript interactive showcase
│   ├── public/data/               # benchmark.json, replay.json & 12 copied paper figures
│   ├── src/
│   │   ├── components/            # Overview, Simulator, Metrics, Data/Audit, Use Cases tabs
│   │   ├── data/types.ts          # Shared TypeScript interfaces
│   │   ├── engine/hybridEngine.ts # Client-side Algorithm 1, Haversine k-NN & DB replay
│   │   └── App.tsx
│   ├── package.json
│   └── vercel.json
├── data/
│   ├── database.db                # Recorded 1,053-row simulated IoT SQLite database
│   ├── raw/                       # Gitignored (~171 MB): AirQualityUCI.csv & India CSV
│   ├── processed/                 # Gitignored (~232 MB): standardized intermediate CSVs
│   └── results/                   # metrics_all_models.csv, metrics_table.csv, test_with_predictions.csv
├── docs/
│   ├── REPO_AUDIT.md              # Honest audit of paper vs code, cleanup log & bug fixes
│   └── screenshots/               # Captured screenshots of all 5 live dashboard tabs
├── legacy_streamlit/
│   └── app.py                     # Original Streamlit dashboard (updated relative paths)
├── paper/
│   ├── Hybrid_Spatio_Temporal_Anomaly_Detection_in_IoT_Sensor_Networks_Using_Edge_Intelligence.pdf
│   └── figures/                   # 23 Matplotlib output PNGs (evaluation & experiments)
├── src/
│   ├── config.py                  # Unified paths and default hyperparameters
│   ├── database.py                # SQLite schema & connection helper
│   ├── spatial_model.py           # Haversine k-NN neighbor registry
│   ├── anomaly_engine.py          # Single-connection DT/DS/DR scorer
│   ├── ml_model.py                # Real-time Isolation Forest helper
│   ├── optimizer.py               # F1 grid-search weight optimizer
│   ├── backend.py                 # FastAPI service (/health, /data, /update_simulation, /optimize_weights, /readings)
│   ├── simulation.py              # 20-node environmental stream simulator
│   ├── preprocessing.py           # Cleaning & schema standardization helpers
│   ├── uci_preprocessing.py       # UCI AirQuality preprocessing
│   ├── india_preprocessing.py     # India weather/AQI preprocessing (grouped by city)
│   ├── train_pipeline.py          # Offline training & test prediction pipeline
│   ├── evaluation.py              # Metrics calculation & Matplotlib plot generation
│   ├── models/                    # ML & statistical model definitions
│   └── experiments/               # ablation, sensitivity, robustness, significance, run_all
├── requirements.txt               # Pinned Python dependencies
├── vercel.json                    # Root Vercel static deploy config for dashboard/
├── .gitignore
└── README.md
```

---

## ✅ Testing & Validation

There is currently **no automated unit-test suite** (`pytest` / Vitest) in the repository. Validate changes with these reproducible checks:

```bash
# 1. Verify Python modules compile cleanly
python3 -m py_compile src/*.py src/models/*.py src/experiments/*.py legacy_streamlit/app.py

# 2. Type-check and build the static dashboard bundle
npm --prefix dashboard run build

# 3. Verify SQLite database row count (expected: 1053)
python3 -c 'import sqlite3; c=sqlite3.connect("data/database.db"); print(c.execute("SELECT COUNT(*) FROM readings").fetchone()[0])'

# 4. Regenerate evaluation metrics and plots (requires Python deps from requirements.txt)
python -m src.evaluation
```

---

## 📊 Results, Dashboard Screenshots & ML Outputs

### Model Performance Comparison (`data/results/metrics_all_models.csv` vs Paper Table 2)

Evaluated on `data/results/test_with_predictions.csv` (**10,525 rows**: 7,060 normal, 3,465 anomaly).

| Model | Precision (CSV) | Recall (CSV) | F1 Score (CSV) | Accuracy (CSV) | Paper Table 2 F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Hybrid** | **0.9690** | **0.4416** | **0.6067** | **0.8115** | **0.61** |
| Temporal | 0.9977 | 0.3740 | 0.5441 | 0.7936 | 0.54 |
| Temp+Spatial\* | 0.9972 | 0.3123 | 0.4756 | 0.7733 | 0.47 |
| IsolationForest | 0.8904 | 0.2626 | 0.4056 | 0.7466 | 0.40 |
| SVM (One-Class) | 0.6667 | 0.2003 | 0.3080 | 0.7038 | 0.30 |
| LOF | 0.4720 | 0.1434 | 0.2200 | 0.6652 | 0.22 |
| Spatial | 0.3012 | 0.1351 | 0.1865 | 0.6121 | 0.18 |

*\*In `src/models/statistical_models.py`, the legacy `combined_model` labeled `Temp+Spatial` sums `temporal_score + rate_score`. Hybrid confusion matrix (`cm_Hybrid.png`) matches Paper Fig. 2 identically: **TN = 7,011 · FP = 49 · FN = 1,935 · TP = 1,530**.*

Earlier prototype run (`data/results/metrics_table.csv`): Custom Model **P = 0.526 / R = 1.000 / F1 = 0.690** vs ML Model **P = 0.419 / R = 0.217 / F1 = 0.286**.

> ⚠️ **Important Research Caveats:** Offline India and UCI preprocessing used pseudo-labels (`anomaly_score > mean + std` with `spatial_score = 0`), mapped `temperature = dew_point_c`, and approximated spatial deviation via per-node AQI mean deviation. See [`docs/REPO_AUDIT.md`](docs/REPO_AUDIT.md) for the complete transparent audit.

---

### Interactive Dashboard Screenshots

Captured from the production Vite build (`dashboard/dist`) at 1440px width using headless Chromium.

#### Live 20-Node Sensor Simulator (Local Cluster Fault Active)
![Live 20-Node Simulator with Local Cluster Fault](docs/screenshots/dashboard_simulator.png)

#### Model Benchmark Arena (Exact CSV vs Paper Table 2)
![Metrics & Graphs Tab](docs/screenshots/dashboard_metrics.png)

#### Data Explorer, Lineage & Audit
![Data & Audit Tab](docs/screenshots/dashboard_data_audit.png)

#### Real-World Use Cases & Domain Weight Presets
![Use Cases Tab](docs/screenshots/dashboard_use_cases.png)

---

### Original ML Model Output Graphs (`paper/figures/`)

| Model Comparison (Fig. 8) | Confusion Matrix — Hybrid (Fig. 2) |
| :---: | :---: |
| ![Model Comparison](paper/figures/model_comparison.png) | ![Hybrid Confusion Matrix](paper/figures/cm_Hybrid.png) |

| ROC Curve — All Models (Fig. 3) | Precision–Recall Curve |
| :---: | :---: |
| ![ROC Curve](paper/figures/roc_all_models.png) | ![Precision-Recall Curve](paper/figures/pr_curve.png) |

| Ablation Study (Fig. 4) | Sensitivity Heatmap (Fig. 5) |
| :---: | :---: |
| ![Ablation Study](paper/figures/ablation_study.png) | ![Sensitivity Heatmap](paper/figures/sensitivity_heatmap.png) |

| Robustness Under Noise (Fig. 6) | Statistical Significance (Fig. 7) |
| :---: | :---: |
| ![Robustness Analysis](paper/figures/robustness.png) | ![Statistical Significance](paper/figures/significance.png) |

| Feature Correlation Heatmap (Fig. 9) | Anomaly Score Distribution (Fig. 10) |
| :---: | :---: |
| ![Feature Correlation Heatmap](paper/figures/correlation_heatmap.png) | ![Anomaly Score Distribution](paper/figures/score_distribution.png) |

| Node-wise Anomaly Rate (Fig. 11) | Sample Node Time Series |
| :---: | :---: |
| ![Node-wise Anomaly Rate](paper/figures/node_anomaly.png) | ![Time Series](paper/figures/time_series.png) |

<details>
<summary>More Confusion Matrices & Legacy Plots (click to expand)</summary>

| Temporal | Spatial | Temp+Spatial |
| :---: | :---: | :---: |
| ![cm_Temporal](paper/figures/cm_Temporal.png) | ![cm_Spatial](paper/figures/cm_Spatial.png) | ![cm_Temp+Spatial](paper/figures/cm_Temp+Spatial.png) |

| IsolationForest | LOF | SVM |
| :---: | :---: | :---: |
| ![cm_IsolationForest](paper/figures/cm_IsolationForest.png) | ![cm_LOF](paper/figures/cm_LOF.png) | ![cm_SVM](paper/figures/cm_SVM.png) |

| Class Distribution | Sensitivity Line Graph | Legacy ROC Curve |
| :---: | :---: | :---: |
| ![Class Distribution](paper/figures/class_distribution.png) | ![Sensitivity Graph](paper/figures/sensitivity_graph.png) | ![Legacy ROC Curve](paper/figures/roc_curve.png) |

</details>

---

## ✍️ Authors, License, References & Acknowledgements

### Authors

Research paper authors (SRM Institute of Science and Technology, Kattankulathur, India — Department of Computing Technologies, Computer Science and Engineering):

- **Nayan Raj** (`nr0498@srmist.edu.in`)
- **Rishav Tandon** (`rt1369@srmist.edu.in`)
- **Dr. R. Subash** (`subashr@srmist.edu.in`)

### License

No `LICENSE` file is currently present in this repository. All rights remain with the authors unless a license is added.

### Selected References

Full bibliography appears on page 17 of the [research paper PDF](paper/Hybrid_Spatio_Temporal_Anomaly_Detection_in_IoT_Sensor_Networks_Using_Edge_Intelligence.pdf):

- Chandola, V., Banerjee, A., & Kumar, V. (2009). *Anomaly detection: A survey.* ACM Computing Surveys, 41(3), 1–58.
- Liu, F. T., Ting, K. M., & Zhou, Z. H. (2008). *Isolation Forest.* Proc. IEEE ICDM, 413–422.
- Breunig, M. M., Kriegel, H. P., Ng, R. T., & Sander, J. (2000). *LOF: Identifying density-based local outliers.* Proc. ACM SIGMOD, 93–104.
- Schölkopf, B., et al. (2001). *Estimating the support of a high-dimensional distribution.* Neural Computation, 13(7), 1443–1471.
- [UCI Machine Learning Repository — Air Quality Dataset](https://archive.ics.uci.edu/ml/datasets/Air+Quality)
- [U.S. EPA — Air Quality Index (AQI) Basics](https://www.epa.gov/aqi)

### Acknowledgements

The authors acknowledge the support of academic mentors and institutional resources at SRM Institute of Science and Technology. README structure inspired by [`banesullivan/README`](https://github.com/banesullivan/README).
