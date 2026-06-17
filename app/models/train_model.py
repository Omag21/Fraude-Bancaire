import os
import pandas as pd

from app.config import MODEL_PATH
from app.data.preprocessing import load_data, preprocess_data, split_data


def train():
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
    from tensorflow import keras

    print("Chargement des données...")
    raw_data = load_data()
    processed_data = preprocess_data(raw_data)
    X_train, X_test, y_train, y_test = split_data(processed_data)
    print("Données chargées et prétraitées.")

    print("Définition du modèle...")
    model = keras.Sequential([
        keras.layers.Input(shape=(X_train.shape[1],)),
        keras.layers.Dense(64, activation="relu"),
        keras.layers.Dense(32, activation="relu"),
        keras.layers.Dense(1, activation="sigmoid"),
    ])

    model.compile(
        optimizer="adam",
        loss="binary_crossentropy",
        metrics=["accuracy"],
    )
    print("Entraînement du modèle...")
    model.fit(X_train, y_train, epochs=10, batch_size=32, verbose=1)
    print("Modèle entraîné. Sauvegarde du modèle...")
    model.save(MODEL_PATH)
    print(f"Modèle sauvegardé à l'emplacement : {MODEL_PATH}")

    print("Évaluation du modèle...")
    _, acc = model.evaluate(X_test, y_test, verbose=1)
    print(f"Précision du modèle : {acc:.4f}")
    return model


if __name__ == "__main__":
    train()
