import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

from src.config import DB_PATH
from src.database import get_connection


def train_model(db_path=DB_PATH):
    with get_connection(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT temperature, humidity, aqi FROM readings")
        data = cursor.fetchall()

    if len(data) < 200:
        return None, None

    x = np.array(data, dtype=float)
    scaler = StandardScaler()
    x_scaled = scaler.fit_transform(x)

    model = IsolationForest(
        n_estimators=300,
        contamination=0.2,
        random_state=42,
    )
    model.fit(x_scaled)
    return model, scaler


def predict_anomaly(model, scaler, temp: float, hum: float, aqi: float) -> int:
    if model is None or scaler is None:
        return 0

    x = np.array([[temp, hum, aqi]], dtype=float)
    x_scaled = scaler.transform(x)
    pred = model.predict(x_scaled)
    return 1 if pred[0] == -1 else 0
