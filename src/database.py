import sqlite3
from src.config import DB_PATH


def get_connection(db_path=DB_PATH):
    db_path = str(db_path)
    return sqlite3.connect(db_path)


def init_db(db_path=DB_PATH):
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                node_id INTEGER,
                temperature REAL,
                humidity REAL,
                aqi REAL,
                latitude REAL,
                longitude REAL,
                temporal_score REAL,
                spatial_score REAL,
                rate_score REAL,
                anomaly_score REAL,
                confidence REAL,
                anomaly_flag INTEGER,
                ml_flag INTEGER,
                true_label INTEGER,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        cursor.execute("PRAGMA table_info(readings)")
        columns = {col[1] for col in cursor.fetchall()}

        if "aqi" not in columns:
            cursor.execute("ALTER TABLE readings ADD COLUMN aqi REAL DEFAULT 0")
        if "ml_flag" not in columns:
            cursor.execute("ALTER TABLE readings ADD COLUMN ml_flag INTEGER DEFAULT 0")
        conn.commit()


if __name__ == "__main__":
    init_db()
    print(f"Initialized database at {DB_PATH}")
