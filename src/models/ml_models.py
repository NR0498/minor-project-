import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM


def get_features(df):
    return df[[
        "temperature",
        "humidity",
        "aqi",
        "temporal_score",
        "spatial_score",
        "rate_score",
    ]].values


def fit_scaler(x_train):
    scaler = StandardScaler()
    return scaler, scaler.fit_transform(x_train)


def transform_scaler(scaler, x_test):
    return scaler.transform(x_test)


def train_isolation_forest(x_train):
    model = IsolationForest(contamination=0.1, random_state=42)
    model.fit(x_train)
    return model


def predict_isolation_forest(model, x_test):
    return np.where(model.predict(x_test) == -1, 1, 0)


def train_lof(x_train, n_neighbors: int = 20):
    model = LocalOutlierFactor(n_neighbors=n_neighbors, contamination=0.1, novelty=True)
    model.fit(x_train)
    return model


def predict_lof(model_or_x, x_test=None):
    # Support both fitted novelty=True model (preferred) and legacy single-array call.
    if x_test is None:
        model = LocalOutlierFactor(n_neighbors=20, contamination=0.1)
        preds = model.fit_predict(model_or_x)
    else:
        preds = model_or_x.predict(x_test)
    return np.where(preds == -1, 1, 0)


def train_svm(x_train):
    model = OneClassSVM(nu=0.1, kernel="rbf", gamma="scale")
    model.fit(x_train)
    return model


def predict_svm(model, x_test):
    return np.where(model.predict(x_test) == -1, 1, 0)
