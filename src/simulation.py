import argparse
import random
import time

import requests


def generate_node_locations(num_nodes: int = 20, seed: int = 42):
    rng = random.Random(seed)
    return {
        node_id: (rng.uniform(12.9, 13.1), rng.uniform(80.1, 80.3))
        for node_id in range(1, num_nodes + 1)
    }


def simulate_reading(node_id: int, lat: float, lon: float, rng: random.Random) -> dict:
    true_label = 0
    temperature = rng.uniform(28, 32)
    humidity = rng.uniform(60, 80)
    aqi = rng.uniform(80, 120)

    # Global heatwave / environmental spike
    if rng.random() < 0.05:
        temperature += rng.uniform(7, 12)
        humidity -= rng.uniform(5, 10)
        aqi += rng.uniform(30, 60)
        true_label = 1

    # Localized cluster anomaly (nodes 5, 6, 7)
    if node_id in (5, 6, 7):
        temperature += rng.uniform(3, 6)
        humidity -= rng.uniform(5, 10)
        true_label = 1

    # Localized AQI spike (nodes 10, 11)
    if node_id in (10, 11) and rng.random() < 0.3:
        aqi += rng.uniform(50, 100)
        true_label = 1

    # Random sensor failure
    if rng.random() < 0.02:
        temperature = rng.uniform(0, 100)
        true_label = 1

    return {
        "node_id": node_id,
        "temperature": temperature,
        "humidity": humidity,
        "aqi": aqi,
        "latitude": lat,
        "longitude": lon,
        "true_label": true_label,
    }


def main():
    parser = argparse.ArgumentParser(description="20-node IoT environmental stream simulator")
    parser.add_argument("--url", default="http://127.0.0.1:8000/data")
    parser.add_argument("--interval", type=float, default=5.0)
    parser.add_argument("--nodes", type=int, default=20)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    rng = random.Random(args.seed)
    locations = generate_node_locations(args.nodes, seed=args.seed)

    print(f"Streaming {args.nodes} nodes to {args.url} every {args.interval}s...")
    while True:
        for node_id in range(1, args.nodes + 1):
            lat, lon = locations[node_id]
            payload = simulate_reading(node_id, lat, lon, rng)
            try:
                response = requests.post(args.url, json=payload, timeout=10)
                print(f"Node {node_id:02d} -> HTTP {response.status_code}")
            except requests.RequestException as exc:
                print(f"Node {node_id:02d} ERROR: {exc}")
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
