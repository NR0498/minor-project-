import math

# In-memory registry of sensor node coordinates: {node_id: (lat, lon)}
NODE_COORDS = {}


def update_node_location(node_id: int, lat: float, lon: float) -> None:
    NODE_COORDS[node_id] = (lat, lon)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(max(1.0 - a, 0.0)))


def get_neighbors(node_id: int, k: int = 3) -> list[int]:
    if node_id not in NODE_COORDS:
        return []

    lat1, lon1 = NODE_COORDS[node_id]
    distances = [
        (other_id, haversine_km(lat1, lon1, lat2, lon2))
        for other_id, (lat2, lon2) in NODE_COORDS.items()
        if other_id != node_id
    ]
    distances.sort(key=lambda item: item[1])
    return [neighbor_id for neighbor_id, _ in distances[:k]]
