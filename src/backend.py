from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.anomaly_engine import compute_anomaly
from src.config import CONFIG, DB_PATH
from src.database import get_connection, init_db
from src.ml_model import predict_anomaly, train_model
from src.optimizer import find_best_weights
from src.spatial_model import update_node_location

init_db()
model, scaler = train_model()

app = FastAPI(
    title="Hybrid Spatio-Temporal Edge Anomaly Detection API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

simulation_state = {
    "heatwave": False,
    "localized_node": None,
    "failure_node": None,
    "alpha": CONFIG["alpha"],
    "beta": CONFIG["beta"],
    "gamma": CONFIG["gamma"],
    "threshold": CONFIG["threshold"],
    "history_window": CONFIG["history_window"],
    "neighbors_k": CONFIG["neighbors_k"],
    "auto_optimize": CONFIG["auto_optimize"],
}


class SensorData(BaseModel):
    node_id: int
    temperature: float
    humidity: float
    aqi: float
    latitude: float
    longitude: float
    true_label: int = 0


class SimulationUpdate(BaseModel):
    alpha: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    beta: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    gamma: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    threshold: Optional[float] = Field(default=None, ge=0.0)
    history_window: Optional[int] = Field(default=None, ge=5, le=200)
    neighbors_k: Optional[int] = Field(default=None, ge=1, le=20)
    auto_optimize: Optional[bool] = None
    heatwave: Optional[bool] = None
    localized_node: Optional[int] = None
    failure_node: Optional[int] = None


@app.get("/health")
def health_check():
    return {"status": "ok", "ml_model_loaded": model is not None}


@app.post("/data")
def receive_data(data: SensorData):
    update_node_location(data.node_id, data.latitude, data.longitude)

    if simulation_state["auto_optimize"]:
        (alpha, beta, gamma), _ = find_best_weights(DB_PATH)
        simulation_state["alpha"] = alpha
        simulation_state["beta"] = beta
        simulation_state["gamma"] = gamma

    temporal, spatial, rate, score, confidence, flag = compute_anomaly(
        data.node_id,
        data.temperature,
        data.humidity,
        data.aqi,
        simulation_state,
        db_path=DB_PATH,
    )

    ml_flag = predict_anomaly(model, scaler, data.temperature, data.humidity, data.aqi)

    with get_connection(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO readings
            (node_id, temperature, humidity, aqi, latitude, longitude,
             temporal_score, spatial_score, rate_score,
             anomaly_score, confidence, anomaly_flag, ml_flag, true_label)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                data.node_id,
                data.temperature,
                data.humidity,
                data.aqi,
                data.latitude,
                data.longitude,
                temporal,
                spatial,
                rate,
                score,
                confidence,
                flag,
                ml_flag,
                data.true_label,
            ),
        )
        conn.commit()

    return {
        "status": "stored",
        "temporal_score": round(temporal, 4),
        "spatial_score": round(spatial, 4),
        "rate_score": round(rate, 4),
        "score": round(score, 4),
        "confidence": round(confidence, 4),
        "flag": flag,
        "ml_flag": ml_flag,
    }


@app.post("/update_simulation")
def update_simulation(update: SimulationUpdate):
    payload = update.model_dump(exclude_none=True)
    simulation_state.update(payload)
    return {"status": "updated", "state": simulation_state}


@app.post("/optimize_weights")
def optimize_weights():
    weights, best_f1 = find_best_weights(DB_PATH)
    simulation_state["alpha"], simulation_state["beta"], simulation_state["gamma"] = weights
    return {"weights": weights, "f1": round(best_f1, 4), "state": simulation_state}


@app.get("/get_simulation")
def get_simulation():
    return simulation_state


@app.get("/readings")
def get_readings(limit: int = 200):
    limit = max(1, min(limit, 2000))
    with get_connection(DB_PATH) as conn:
        conn.row_factory = None
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM readings ORDER BY id DESC LIMIT ?",
            (limit,),
        )
        cols = [desc[0] for desc in cursor.description]
        rows = [dict(zip(cols, row)) for row in cursor.fetchall()]
    rows.reverse()
    return {"count": len(rows), "readings": rows}
