from src.config import CONFIG, DB_PATH
from src.database import get_connection
from src.spatial_model import get_neighbors


def compute_temporal_deviation(cursor, node_id: int, current_temp: float, window: int = 20) -> float:
    cursor.execute(
        "SELECT temperature FROM readings WHERE node_id=? ORDER BY id DESC LIMIT ?",
        (node_id, window),
    )
    history = cursor.fetchall()
    if len(history) < 5:
        return 0.0
    temps = [row[0] for row in history if row[0] is not None]
    if len(temps) < 5:
        return 0.0
    mean_temp = sum(temps) / len(temps)
    return abs(current_temp - mean_temp)


def compute_spatial_deviation(cursor, node_id: int, current_temp: float, k: int = 3) -> float:
    neighbors = get_neighbors(node_id, k=k)
    neighbor_temps = []
    for neighbor_id in neighbors:
        cursor.execute(
            "SELECT temperature FROM readings WHERE node_id=? ORDER BY id DESC LIMIT 1",
            (neighbor_id,),
        )
        result = cursor.fetchone()
        if result and result[0] is not None:
            neighbor_temps.append(result[0])

    if not neighbor_temps:
        return 0.0
    return sum(abs(current_temp - t) for t in neighbor_temps) / len(neighbor_temps)


def compute_rate_of_change(cursor, node_id: int, current_temp: float) -> float:
    cursor.execute(
        "SELECT temperature FROM readings WHERE node_id=? ORDER BY id DESC LIMIT 1",
        (node_id,),
    )
    prev = cursor.fetchone()
    if prev and prev[0] is not None:
        return abs(current_temp - prev[0])
    return 0.0


def compute_anomaly(
    node_id: int,
    temperature: float,
    humidity: float,
    aqi: float,
    simulation_state: dict,
    db_path=DB_PATH,
):
    window = int(simulation_state.get("history_window", CONFIG["history_window"]))
    k = int(simulation_state.get("neighbors_k", CONFIG["neighbors_k"]))

    with get_connection(db_path) as conn:
        cursor = conn.cursor()
        dt = compute_temporal_deviation(cursor, node_id, temperature, window=window)
        ds = compute_spatial_deviation(cursor, node_id, temperature, k=k)
        dr = compute_rate_of_change(cursor, node_id, temperature)

    alpha = float(simulation_state.get("alpha", CONFIG["alpha"]))
    beta = float(simulation_state.get("beta", CONFIG["beta"]))
    gamma = float(simulation_state.get("gamma", CONFIG["gamma"]))
    threshold = float(simulation_state.get("threshold", CONFIG["threshold"]))

    anomaly_score = alpha * dt + beta * ds + gamma * dr
    anomaly_flag = 1 if anomaly_score > threshold else 0
    confidence = min(anomaly_score / (threshold + 1e-6), 1.0)

    return dt, ds, dr, anomaly_score, confidence, anomaly_flag
