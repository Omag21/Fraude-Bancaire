import os

import numpy as np

from app.config import FEATURE_COLUMNS_PATH, MODEL_PATH, SCALER_PATH
from app.data.preprocessing import preprocess_transaction

_model = None


def _load_or_train_model():
    global _model

    if _model is not None:
        return _model

    # Réentraîner si le modèle, les colonnes OU le scaler sont absents.
    # (Le scaler est requis pour appliquer la même standardisation qu'à l'entraînement.)
    if (
        not os.path.exists(MODEL_PATH)
        or not os.path.exists(FEATURE_COLUMNS_PATH)
        or not os.path.exists(SCALER_PATH)
    ):
        from app.models.train_model import train

        _model = train()
        return _model

    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
    from tensorflow import keras

    _model = keras.models.load_model(MODEL_PATH)
    return _model


def predict_from_vector(data):
    model = _load_or_train_model()
    input_data = np.array(data, dtype=float).reshape(1, -1)
    prediction = model.predict(input_data, verbose=0)
    return float(prediction[0][0])


def predict_from_transaction(transaction: dict):
    model = _load_or_train_model()
    prepared = preprocess_transaction(transaction)
    prediction = model.predict(prepared.to_numpy(dtype=float), verbose=0)
    return float(prediction[0][0])
