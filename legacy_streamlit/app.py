from pathlib import Path
import sqlite3

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import requests
import streamlit as st
import streamlit.components.v1 as components


DB_PATH = Path("data/database.db")
METRICS_PATH = Path("data/results/metrics_all_models.csv")
LEGACY_METRICS_PATH = Path("data/results/metrics_table.csv")
GRAPH_DIRS = [Path("paper/figures")]
SENSOR_COLUMNS = ["temperature", "humidity", "aqi"]
SCORE_COLUMNS = ["temporal_score", "spatial_score", "rate_score", "anomaly_score"]
PALETTE = {
    "temperature": "#ff6b4a",
    "humidity": "#2f80ed",
    "aqi": "#f2b84b",
    "temporal_score": "#9b5de5",
    "spatial_score": "#00b4d8",
    "rate_score": "#2ec4b6",
    "anomaly_score": "#ff3366",
}


st.set_page_config(
    page_title="Spatio-Temporal Edge Climate Research Lab",
    page_icon="ST",
    layout="wide",
)


def inject_theme():
    st.markdown(
        """
        <style>
        @keyframes floatIn {
            from { opacity: 0; transform: translateY(16px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes pulseGlow {
            0%, 100% { box-shadow: 0 0 0 rgba(255, 51, 102, 0); }
            50% { box-shadow: 0 0 28px rgba(255, 51, 102, 0.22); }
        }
        @keyframes radarSweep {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .stApp {
            background:
                radial-gradient(circle at 18% 8%, rgba(46, 196, 182, 0.14), transparent 28%),
                radial-gradient(circle at 88% 2%, rgba(255, 107, 74, 0.16), transparent 24%),
                linear-gradient(135deg, #07111f 0%, #101828 46%, #111827 100%);
            color: #eef2f7;
        }
        section[data-testid="stSidebar"] {
            background: rgba(7, 17, 31, 0.9);
            border-right: 1px solid rgba(255, 255, 255, 0.08);
        }
        div[data-testid="stMetric"] {
            animation: floatIn 0.7s ease both;
            background: linear-gradient(145deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04));
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 8px;
            padding: 16px;
        }
        div[data-testid="stMetric"] label, div[data-testid="stMetric"] [data-testid="stMetricValue"] {
            color: #f8fafc !important;
        }
        .hero {
            position: relative;
            overflow: hidden;
            min-height: 230px;
            border: 1px solid rgba(255,255,255,0.12);
            border-radius: 8px;
            padding: 30px;
            margin-bottom: 18px;
            background:
                linear-gradient(135deg, rgba(11, 31, 48, 0.92), rgba(19, 46, 58, 0.86)),
                url("https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=80");
            background-size: cover;
            background-position: center;
            animation: floatIn 0.8s ease both;
        }
        .hero:before {
            content: "";
            position: absolute;
            right: -150px;
            top: -150px;
            width: 380px;
            height: 380px;
            border-radius: 50%;
            border: 1px solid rgba(46, 196, 182, 0.24);
            background: conic-gradient(from 90deg, rgba(46,196,182,0.34), transparent 32%, rgba(255,51,102,0.25), transparent 70%);
            animation: radarSweep 12s linear infinite;
        }
        .hero h1 {
            position: relative;
            max-width: 850px;
            margin: 0;
            font-size: clamp(2rem, 5vw, 4.25rem);
            letter-spacing: 0;
            line-height: 1;
            color: #ffffff;
        }
        .hero p {
            position: relative;
            max-width: 760px;
            margin-top: 16px;
            color: #d7e2ef;
            font-size: 1.05rem;
        }
        .signal-strip {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
            gap: 12px;
            margin: 14px 0 10px;
        }
        .signal-card {
            animation: floatIn 0.75s ease both;
            background: rgba(255, 255, 255, 0.075);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 8px;
            padding: 14px 16px;
        }
        .signal-card strong {
            display: block;
            color: #ffffff;
            font-size: 1.35rem;
            line-height: 1.2;
        }
        .signal-card span {
            color: #aebbd0;
            font-size: 0.82rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
        }
        .hot {
            animation: pulseGlow 2.2s ease-in-out infinite;
            border-color: rgba(255, 51, 102, 0.5);
        }
        .section-title {
            margin: 18px 0 8px;
            font-size: 1.25rem;
            font-weight: 700;
            color: #ffffff;
        }
        div[data-testid="stPlotlyChart"] {
            animation: floatIn 0.6s ease both;
        }
        .stTabs [data-baseweb="tab-list"] {
            gap: 8px;
        }
        .stTabs [data-baseweb="tab"] {
            border-radius: 8px;
            background: rgba(255,255,255,0.07);
            border: 1px solid rgba(255,255,255,0.08);
        }
        .stDataFrame, div[data-testid="stImage"] {
            animation: floatIn 0.6s ease both;
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


@st.cache_data(ttl=5)
def load_readings():
    if not DB_PATH.exists():
        return pd.DataFrame()

    with sqlite3.connect(DB_PATH) as conn:
        df = pd.read_sql("SELECT * FROM readings", conn)

    if df.empty:
        return df

    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
    numeric_cols = [
        "temperature",
        "humidity",
        "aqi",
        "latitude",
        "longitude",
        "temporal_score",
        "spatial_score",
        "rate_score",
        "anomaly_score",
        "confidence",
        "anomaly_flag",
        "ml_flag",
        "true_label",
    ]
    for col in numeric_cols:
        if col in df:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    return df.dropna(subset=["timestamp"]).sort_values("timestamp")


@st.cache_data(ttl=30)
def load_model_metrics():
    if METRICS_PATH.exists():
        return pd.read_csv(METRICS_PATH)
    return pd.DataFrame()


@st.cache_data(ttl=30)
def load_legacy_metrics():
    if LEGACY_METRICS_PATH.exists():
        return pd.read_csv(LEGACY_METRICS_PATH)
    return pd.DataFrame()


@st.cache_data(ttl=30)
def discover_graphs():
    paths = []
    seen = set()
    for graph_dir in GRAPH_DIRS:
        if not graph_dir.exists():
            continue
        for path in graph_dir.glob("*.png"):
            if path.name in seen:
                continue
            seen.add(path.name)
            paths.append(path)
    return sorted(paths, key=lambda item: item.name.lower())


def style_plot(fig, height=420):
    fig.update_layout(
        template="plotly_dark",
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(5, 13, 25, 0.6)",
        font=dict(color="#eef2f7"),
        margin=dict(l=16, r=16, t=54, b=16),
        height=height,
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="left", x=0),
    )
    fig.update_xaxes(gridcolor="rgba(255,255,255,0.08)")
    fig.update_yaxes(gridcolor="rgba(255,255,255,0.08)")
    return fig


def post_simulation_settings(alpha, beta, gamma, threshold):
    payload = {
        "alpha": alpha,
        "beta": beta,
        "gamma": gamma,
        "threshold": threshold,
    }
    return requests.post("http://127.0.0.1:8000/update_simulation", json=payload, timeout=2)


def readable_name(path):
    return path.stem.replace("cm_", "Confusion Matrix - ").replace("_", " ").title()


def filtered_by_window(df, window):
    if window == "All data" or df.empty:
        return df
    hours = {
        "Last 15 minutes": 0.25,
        "Last 1 hour": 1,
        "Last 6 hours": 6,
        "Last 24 hours": 24,
    }[window]
    cutoff = df["timestamp"].max() - pd.Timedelta(hours=hours)
    return df[df["timestamp"] >= cutoff]


def latest_readings(df):
    return df.sort_values("timestamp").groupby("node_id", as_index=False).tail(1)


inject_theme()

st.markdown(
    """
    <div class="hero">
        <h1>Spatio-Temporal Edge Climate Research Lab</h1>
        <p>Live sensor telemetry, anomaly intelligence, model evaluation, and experiment artifacts in one interactive research dashboard.</p>
    </div>
    """,
    unsafe_allow_html=True,
)

with st.sidebar:
    st.header("Mission Control")
    refresh = st.toggle("Auto refresh", value=False)
    refresh_seconds = st.slider("Refresh cadence", 5, 60, 15, step=5)
    if refresh:
        components.html(
            f"<script>setTimeout(() => window.parent.location.reload(), {refresh_seconds * 1000});</script>",
            height=0,
        )

    st.divider()
    st.subheader("Simulation Weights")
    alpha = st.slider("Temporal weight alpha", 0.0, 1.0, 0.5, 0.01)
    beta = st.slider("Spatial weight beta", 0.0, 1.0, 0.3, 0.01)
    gamma = st.slider("Rate weight gamma", 0.0, 1.0, 0.2, 0.01)
    threshold = st.slider("Anomaly threshold", 0.0, 20.0, 10.0, 0.1)

    if st.button("Apply Settings", width="stretch"):
        try:
            response = post_simulation_settings(alpha, beta, gamma, threshold)
            response.raise_for_status()
            st.success("Simulation settings updated.")
        except requests.RequestException:
            st.warning("Backend is not running at http://127.0.0.1:8000.")

    st.divider()
    time_window = st.selectbox(
        "Time window",
        ["All data", "Last 15 minutes", "Last 1 hour", "Last 6 hours", "Last 24 hours"],
    )
    smooth_window = st.slider("Rolling average window", 1, 25, 5)


df = filtered_by_window(load_readings(), time_window)
metrics_df = load_model_metrics()
legacy_metrics_df = load_legacy_metrics()
graph_paths = discover_graphs()

if df.empty:
    st.warning("Waiting for sensor data. Start the FastAPI backend and run simulation.py to populate database.db.")
    st.stop()

nodes = sorted(df["node_id"].dropna().unique().astype(int).tolist())
selected_nodes = st.sidebar.multiselect("Nodes", nodes, default=nodes[: min(6, len(nodes))])
if not selected_nodes:
    selected_nodes = nodes

selected_sensors = st.sidebar.multiselect(
    "Sensors",
    SENSOR_COLUMNS,
    default=SENSOR_COLUMNS,
)
selected_scores = st.sidebar.multiselect(
    "Anomaly components",
    SCORE_COLUMNS,
    default=SCORE_COLUMNS,
)

view_df = df[df["node_id"].isin(selected_nodes)].copy()
latest = latest_readings(view_df)
anomaly_count = int(view_df["anomaly_flag"].fillna(0).sum())
ml_count = int(view_df["ml_flag"].fillna(0).sum()) if "ml_flag" in view_df else 0
alert_rate = anomaly_count / max(len(view_df), 1)
mean_confidence = view_df["confidence"].fillna(0).mean()
peak_score = view_df["anomaly_score"].fillna(0).max()

st.markdown(
    f"""
    <div class="signal-strip">
        <div class="signal-card"><span>Total readings</span><strong>{len(view_df):,}</strong></div>
        <div class="signal-card hot"><span>Rule anomalies</span><strong>{anomaly_count:,}</strong></div>
        <div class="signal-card"><span>ML detections</span><strong>{ml_count:,}</strong></div>
        <div class="signal-card"><span>Alert rate</span><strong>{alert_rate:.1%}</strong></div>
        <div class="signal-card"><span>Avg confidence</span><strong>{mean_confidence:.2f}</strong></div>
        <div class="signal-card"><span>Peak score</span><strong>{peak_score:.2f}</strong></div>
    </div>
    """,
    unsafe_allow_html=True,
)

overview_tab, telemetry_tab, intelligence_tab, models_tab, gallery_tab, data_tab = st.tabs(
    ["Live Map", "Telemetry", "Anomaly Lab", "Model Arena", "Graph Gallery", "Data"]
)

with overview_tab:
    left, right = st.columns([1.45, 1])

    with left:
        map_fig = px.scatter_map(
            latest,
            lat="latitude",
            lon="longitude",
            color="anomaly_score",
            size=np.clip(latest["anomaly_score"].fillna(0) + 1, 1, None),
            hover_name="node_id",
            hover_data={
                "temperature": ":.2f",
                "humidity": ":.2f",
                "aqi": ":.2f",
                "confidence": ":.2f",
                "anomaly_flag": True,
                "latitude": False,
                "longitude": False,
            },
            color_continuous_scale=["#2ec4b6", "#f2b84b", "#ff3366"],
            zoom=10,
            map_style="carto-darkmatter",
            title="Current Node Risk Field",
        )
        style_plot(map_fig, 560)
        st.plotly_chart(map_fig, width="stretch")

    with right:
        status_counts = latest["anomaly_flag"].fillna(0).map({0: "Normal", 1: "Alert"}).value_counts()
        donut = go.Figure(
            data=[
                go.Pie(
                    labels=status_counts.index,
                    values=status_counts.values,
                    hole=0.62,
                    marker=dict(colors=["#2ec4b6", "#ff3366"]),
                    textinfo="label+percent",
                )
            ]
        )
        style_plot(donut, 265)
        donut.update_layout(title="Latest Network State", showlegend=False)
        st.plotly_chart(donut, width="stretch")

        leaderboard = (
            latest[["node_id", "anomaly_score", "confidence", "temperature", "aqi"]]
            .sort_values("anomaly_score", ascending=False)
            .head(8)
        )
        st.markdown('<div class="section-title">Highest-risk nodes</div>', unsafe_allow_html=True)
        st.dataframe(
            leaderboard,
            width="stretch",
            hide_index=True,
            column_config={
                "anomaly_score": st.column_config.ProgressColumn(
                    "score", min_value=0, max_value=max(float(peak_score), 1.0), format="%.2f"
                ),
                "confidence": st.column_config.ProgressColumn(
                    "confidence", min_value=0, max_value=1, format="%.2f"
                ),
            },
        )

with telemetry_tab:
    if selected_sensors:
        sensor_long = view_df.melt(
            id_vars=["timestamp", "node_id", "anomaly_flag"],
            value_vars=selected_sensors,
            var_name="sensor",
            value_name="value",
        )
        sensor_long["rolling_value"] = sensor_long.groupby(["node_id", "sensor"])["value"].transform(
            lambda series: series.rolling(smooth_window, min_periods=1).mean()
        )
        fig = px.line(
            sensor_long,
            x="timestamp",
            y="rolling_value",
            color="sensor",
            line_group="node_id",
            facet_row="sensor" if len(selected_sensors) > 1 else None,
            hover_data=["node_id", "value", "anomaly_flag"],
            color_discrete_map=PALETTE,
            title="Sensor Streams With Rolling Smoothing",
        )
        style_plot(fig, 620)
        fig.update_yaxes(matches=None)
        st.plotly_chart(fig, width="stretch")

    col_a, col_b = st.columns(2)
    with col_a:
        scatter = px.scatter(
            view_df,
            x="temperature",
            y="aqi",
            color="anomaly_score",
            size=np.clip(view_df["confidence"].fillna(0) + 0.15, 0.15, 1.15),
            hover_data=["node_id", "humidity", "anomaly_flag"],
            color_continuous_scale=["#2ec4b6", "#f2b84b", "#ff3366"],
            title="Temperature x AQI Risk Space",
        )
        style_plot(scatter, 420)
        st.plotly_chart(scatter, width="stretch")

    with col_b:
        heat = (
            view_df.assign(hour=view_df["timestamp"].dt.hour)
            .pivot_table(index="node_id", columns="hour", values="anomaly_score", aggfunc="mean")
            .fillna(0)
        )
        heatmap = px.imshow(
            heat,
            aspect="auto",
            color_continuous_scale=["#102a43", "#2ec4b6", "#f2b84b", "#ff3366"],
            title="Hourly Mean Anomaly Intensity",
            labels=dict(x="Hour", y="Node", color="score"),
        )
        style_plot(heatmap, 420)
        st.plotly_chart(heatmap, width="stretch")

with intelligence_tab:
    if selected_scores:
        score_long = view_df.melt(
            id_vars=["timestamp", "node_id", "anomaly_flag"],
            value_vars=selected_scores,
            var_name="component",
            value_name="score",
        )
        score_fig = px.area(
            score_long,
            x="timestamp",
            y="score",
            color="component",
            line_group="node_id",
            hover_data=["node_id", "anomaly_flag"],
            color_discrete_map=PALETTE,
            title="Anomaly Component Energy",
        )
        style_plot(score_fig, 530)
        st.plotly_chart(score_fig, width="stretch")

    col_a, col_b = st.columns(2)
    with col_a:
        reliability = (
            1 - view_df.groupby("node_id")["anomaly_flag"].mean().sort_values(ascending=True)
        ).reset_index(name="reliability")
        reliability_fig = px.bar(
            reliability,
            x="reliability",
            y="node_id",
            orientation="h",
            color="reliability",
            color_continuous_scale=["#ff3366", "#f2b84b", "#2ec4b6"],
            title="Node Reliability",
        )
        style_plot(reliability_fig, 430)
        st.plotly_chart(reliability_fig, width="stretch")

    with col_b:
        distribution = px.histogram(
            view_df,
            x="anomaly_score",
            color="anomaly_flag",
            nbins=36,
            marginal="box",
            color_discrete_map={0: "#2ec4b6", 1: "#ff3366"},
            title="Anomaly Score Distribution",
        )
        style_plot(distribution, 430)
        st.plotly_chart(distribution, width="stretch")

    timeline_df = view_df.copy()
    timeline_df["minute"] = timeline_df["timestamp"].dt.floor("min")
    timeline_df = (
        timeline_df.groupby("minute", as_index=False)
        .agg(anomalies=("anomaly_flag", "sum"), avg_score=("anomaly_score", "mean"), readings=("id", "count"))
    )
    timeline = go.Figure()
    timeline.add_trace(go.Bar(x=timeline_df["minute"], y=timeline_df["anomalies"], name="anomalies", marker_color="#ff3366"))
    timeline.add_trace(go.Scatter(x=timeline_df["minute"], y=timeline_df["avg_score"], name="avg score", yaxis="y2", line=dict(color="#2ec4b6", width=3)))
    timeline.update_layout(
        title="Alert Timeline",
        yaxis=dict(title="anomalies"),
        yaxis2=dict(title="avg score", overlaying="y", side="right"),
    )
    style_plot(timeline, 430)
    st.plotly_chart(timeline, width="stretch")

with models_tab:
    if not metrics_df.empty:
        col_a, col_b = st.columns([1.25, 1])
        metric_cols = [col for col in ["precision", "recall", "f1", "accuracy"] if col in metrics_df.columns]
        with col_a:
            metric_choice = st.segmented_control("Model metric", metric_cols, default="f1")
            model_fig = px.bar(
                metrics_df.sort_values(metric_choice, ascending=False),
                x="Model",
                y=metric_choice,
                color=metric_choice,
                color_continuous_scale=["#2f80ed", "#2ec4b6", "#f2b84b"],
                title=f"Model Ranking by {metric_choice.upper()}",
            )
            style_plot(model_fig, 460)
            st.plotly_chart(model_fig, width="stretch")

        with col_b:
            radar_metrics = metric_cols
            radar = go.Figure()
            for _, row in metrics_df.iterrows():
                radar.add_trace(
                    go.Scatterpolar(
                        r=[row[col] for col in radar_metrics] + [row[radar_metrics[0]]],
                        theta=radar_metrics + [radar_metrics[0]],
                        fill="toself",
                        name=row["Model"],
                    )
                )
            radar.update_layout(
                title="Metric Shape Radar",
                polar=dict(radialaxis=dict(visible=True, range=[0, 1])),
            )
            style_plot(radar, 460)
            st.plotly_chart(radar, width="stretch")

        st.dataframe(metrics_df, width="stretch", hide_index=True)
    else:
        st.info("metrics_all_models.csv was not found.")

    if not legacy_metrics_df.empty:
        legacy_long = legacy_metrics_df.melt(id_vars="Metric", var_name="Model", value_name="Score")
        legacy_fig = px.bar(
            legacy_long,
            x="Metric",
            y="Score",
            color="Model",
            barmode="group",
            title="Custom Model vs ML Baseline",
            color_discrete_sequence=["#2ec4b6", "#ff6b4a"],
        )
        style_plot(legacy_fig, 390)
        st.plotly_chart(legacy_fig, width="stretch")

with gallery_tab:
    if not graph_paths:
        st.info("No generated PNG graphs found yet.")
    else:
        categories = {
            "All": graph_paths,
            "Confusion Matrices": [p for p in graph_paths if p.name.startswith("cm_") or "confusion" in p.name],
            "Curves": [p for p in graph_paths if "roc" in p.name or "pr_curve" in p.name],
            "Sensitivity": [p for p in graph_paths if "sensitivity" in p.name],
            "Experiments": [
                p
                for p in graph_paths
                if any(key in p.name for key in ["ablation", "robustness", "significance", "comparison"])
            ],
        }
        category = st.radio("Graph set", list(categories.keys()), horizontal=True)
        selected_graphs = categories[category] or graph_paths
        st.caption(f"Showing {len(selected_graphs)} generated graph files.")

        for index in range(0, len(selected_graphs), 3):
            cols = st.columns(3)
            for col, graph_path in zip(cols, selected_graphs[index : index + 3]):
                with col:
                    st.image(str(graph_path), caption=readable_name(graph_path), width="stretch")

with data_tab:
    col_a, col_b = st.columns([1, 1])
    with col_a:
        st.markdown('<div class="section-title">Filtered readings</div>', unsafe_allow_html=True)
        st.dataframe(view_df.sort_values("timestamp", ascending=False), width="stretch", hide_index=True)
    with col_b:
        export_cols = [
            "timestamp",
            "node_id",
            "temperature",
            "humidity",
            "aqi",
            "anomaly_score",
            "confidence",
            "anomaly_flag",
            "ml_flag",
            "true_label",
        ]
        st.markdown('<div class="section-title">Download selection</div>', unsafe_allow_html=True)
        st.download_button(
            "Download filtered CSV",
            view_df[[col for col in export_cols if col in view_df.columns]].to_csv(index=False).encode("utf-8"),
            file_name="filtered_sensor_readings.csv",
            mime="text/csv",
            width="stretch",
        )
        st.json(
            {
                "nodes_selected": selected_nodes,
                "time_window": time_window,
                "graphs_discovered": len(graph_paths),
                "latest_timestamp": str(view_df["timestamp"].max()),
            }
        )
