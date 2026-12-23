import numpy as np


def _zscore(series):
    return (series - series.mean()) / (series.std() + 1e-6)


def compute_pseudo_spatial(df):
    """Per-node AQI deviation used in offline evaluation where neighbor graphs are absent."""
    return (df["aqi"] - df.groupby("node_id")["aqi"].transform("mean")).abs()


def temporal_model(df):
    threshold = df["temporal_score"].mean() + df["temporal_score"].std()
    return (df["temporal_score"] > threshold).astype(int)


def spatial_model(df):
    spatial_score = compute_pseudo_spatial(df)
    threshold = spatial_score.mean() + spatial_score.std()
    return (spatial_score > threshold).astype(int)


def combined_model(df):
    """Note: preserves original baseline definition combining temporal + rate scores."""
    score = df["temporal_score"] + df["rate_score"]
    threshold = score.mean() + score.std()
    return (score > threshold).astype(int)


def hybrid_scores(df, alpha: float = 0.6, beta: float = 0.25, gamma: float = 0.15):
    spatial = compute_pseudo_spatial(df)
    t = _zscore(df["temporal_score"])
    s = _zscore(spatial)
    r = _zscore(df["rate_score"])
    return alpha * t + beta * s + gamma * r


def hybrid_model(df, alpha: float = 0.6, beta: float = 0.25, gamma: float = 0.15, percentile: float = 85):
    score = hybrid_scores(df, alpha=alpha, beta=beta, gamma=gamma)
    threshold = np.percentile(score, percentile)
    return (score > threshold).astype(int)
