from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
RESULTS_DIR = DATA_DIR / "results"
FIGURES_DIR = ROOT_DIR / "paper" / "figures"

DB_PATH = DATA_DIR / "database.db"
METRICS_PATH = RESULTS_DIR / "metrics_all_models.csv"
LEGACY_METRICS_PATH = RESULTS_DIR / "metrics_table.csv"
TEST_PREDICTIONS_PATH = RESULTS_DIR / "test_with_predictions.csv"
MEGA_DATASET_PATH = PROCESSED_DIR / "mega_dataset.csv"
INDIA_RAW_PATH = RAW_DIR / "india_weather_air_quality.csv"
UCI_RAW_PATH = RAW_DIR / "AirQualityUCI.csv"

CONFIG = {
    "alpha": 0.6,
    "beta": 0.25,
    "gamma": 0.15,
    "threshold": 3.0,
    "history_window": 20,
    "neighbors_k": 3,
    "auto_optimize": False,
}
