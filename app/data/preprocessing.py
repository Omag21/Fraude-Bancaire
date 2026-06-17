import sys
import os

# Ajouter le répertoire racine du projet au chemin de recherche des modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

import json
import pickle

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from app.config import DATA_PATH, FEATURE_COLUMNS_PATH, SCALER_PATH

TARGET_COLUMN = "Target"
POSITIVE_LABELS = {"Fraude", "Suspect"}
DROP_COLUMNS = ["Identifiant operation"]
RAW_FEATURE_COLUMNS = [
    "ID Clients",
    "Numero de compte",
    "Type de transaction",
    "Status operation",
    "Localisation",
    "Date",
    "Montant",
]


def load_data():
    return pd.read_csv(DATA_PATH, sep=";")


def _prepare_features(df: pd.DataFrame) -> pd.DataFrame:
    print("Étape 1 : Vérification initiale des colonnes", df.columns.tolist())
    working_df = df.copy()

    # Protéger la colonne Target
    target_column = working_df[TARGET_COLUMN] if TARGET_COLUMN in working_df.columns else None

    working_df = working_df.dropna()
    print("Étape 2 : Après suppression des valeurs manquantes", working_df.columns.tolist())

    if "Date" in working_df.columns:
        parsed_date = pd.to_datetime(working_df["Date"], errors="coerce")
        working_df["transaction_hour"] = parsed_date.dt.hour.fillna(0).astype(int)
        working_df["transaction_day"] = parsed_date.dt.day.fillna(0).astype(int)
        working_df["transaction_month"] = parsed_date.dt.month.fillna(0).astype(int)
        working_df = working_df.drop(columns=["Date"])
        print("Étape 3 : Après transformation de la colonne Date", working_df.columns.tolist())

    existing_drop_columns = [column for column in DROP_COLUMNS if column in working_df.columns]
    if existing_drop_columns:
        working_df = working_df.drop(columns=existing_drop_columns)
        print("Étape 4 : Après suppression des colonnes inutiles", working_df.columns.tolist())

    # Réintégrer la colonne Target après les transformations
    if target_column is not None:
        working_df[TARGET_COLUMN] = target_column
        print("Étape 5 : Après réintégration de la colonne Target", working_df.columns.tolist())

    # Exclure Target de l'encodage one-hot
    features = working_df.drop(columns=[TARGET_COLUMN])
    encoded_features = pd.get_dummies(features, drop_first=False)
    encoded_features[TARGET_COLUMN] = target_column

    return encoded_features


def _save_feature_columns(columns: list[str]) -> None:
    with open(FEATURE_COLUMNS_PATH, "w", encoding="utf-8") as file:
        json.dump(columns, file, ensure_ascii=True, indent=2)


def load_feature_columns() -> list[str]:
    with open(FEATURE_COLUMNS_PATH, "r", encoding="utf-8") as file:
        return json.load(file)


def _save_scaler(scaler: StandardScaler, columns: list[str]) -> None:
    """Sauvegarde le scaler entraîné et la liste des colonnes numériques concernées."""
    with open(SCALER_PATH, "wb") as file:
        pickle.dump({"scaler": scaler, "columns": columns}, file)


def load_scaler():
    """Charge le scaler entraîné. Retourne (scaler, columns) ou (None, []) si absent."""
    if not os.path.exists(SCALER_PATH):
        return None, []
    with open(SCALER_PATH, "rb") as file:
        data = pickle.load(file)
    return data["scaler"], data["columns"]


def _handle_outliers(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    """Gère les valeurs aberrantes en utilisant l'IQR."""
    for column in columns:
        if column in df.columns:
            Q1 = df[column].quantile(0.25)
            Q3 = df[column].quantile(0.75)
            IQR = Q3 - Q1
            lower_bound = Q1 - 1.5 * IQR
            upper_bound = Q3 + 1.5 * IQR
            df = df[(df[column] >= lower_bound) & (df[column] <= upper_bound)]
    return df


def preprocess_data(df: pd.DataFrame) -> pd.DataFrame:
    """Pipeline complet de prétraitement des données."""
    # Gestion des valeurs aberrantes
    numeric_columns = df.select_dtypes(include=['float64', 'int64']).columns.tolist()
    df = _handle_outliers(df, numeric_columns)

    # Préparation des caractéristiques
    df = _prepare_features(df)

    # Standardisation des colonnes numériques
    scaler = StandardScaler()
    numeric_preprocessed = df.select_dtypes(include=['float64', 'int64']).columns.tolist()
    # Ne pas standardiser la colonne cible
    numeric_preprocessed = [col for col in numeric_preprocessed if col != TARGET_COLUMN]
    if numeric_preprocessed:
        df[numeric_preprocessed] = scaler.fit_transform(df[numeric_preprocessed])
        # Sauvegarder le scaler pour réappliquer EXACTEMENT la même transformation à la prédiction
        _save_scaler(scaler, numeric_preprocessed)

    # Sauvegarde des colonnes de caractéristiques (SANS Target)
    feature_columns = [col for col in df.columns if col != TARGET_COLUMN]
    _save_feature_columns(feature_columns)

    return df


def split_data(df: pd.DataFrame, test_size: float = 0.2, random_state: int = 42):
    """Divise les données en ensembles d'entraînement et de test."""
    if TARGET_COLUMN not in df.columns:
        raise KeyError(f"La colonne cible '{TARGET_COLUMN}' est absente des données. Vérifiez le prétraitement.")

    # Encoder la colonne Target
    df_copy = df.copy()
    df_copy[TARGET_COLUMN] = df_copy[TARGET_COLUMN].map({label: 1 if label in POSITIVE_LABELS else 0 for label in df_copy[TARGET_COLUMN].unique()})
    
    X = df_copy.drop(columns=[TARGET_COLUMN])
    y = df_copy[TARGET_COLUMN]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )
    return X_train, X_test, y_train, y_test


def preprocess_transaction(transaction: dict) -> pd.DataFrame:
    """Prétraite une transaction unique pour la prédiction."""
    print("Conversion de la transaction en DataFrame...")
    row = {column: transaction.get(column) for column in RAW_FEATURE_COLUMNS}
    df = pd.DataFrame([row])
    
    # Appliquer les mêmes transformations que dans _prepare_features
    working_df = df.copy()
    
    if "Date" in working_df.columns:
        parsed_date = pd.to_datetime(working_df["Date"], errors="coerce")
        working_df["transaction_hour"] = parsed_date.dt.hour.fillna(0).astype(int)
        working_df["transaction_day"] = parsed_date.dt.day.fillna(0).astype(int)
        working_df["transaction_month"] = parsed_date.dt.month.fillna(0).astype(int)
        working_df = working_df.drop(columns=["Date"])
    
    # Supprimer les colonnes inutiles
    existing_drop_columns = [column for column in DROP_COLUMNS if column in working_df.columns]
    if existing_drop_columns:
        working_df = working_df.drop(columns=existing_drop_columns)
    
    # Appliquer l'encodage one-hot
    working_df = pd.get_dummies(working_df, drop_first=False)
    
    # Aligner avec les colonnes de caractéristiques attendues
    print("Chargement des colonnes de caractéristiques...")
    feature_columns = load_feature_columns()
    print(f"Nombre de colonnes attendues : {len(feature_columns)}")
    print(f"Nombre de colonnes actuelles : {len(working_df.columns)}")
    
    # Réindexer pour correspondre aux colonnes d'entraînement
    X = working_df.reindex(columns=feature_columns, fill_value=0)
    print(f"Nombre de colonnes après réindexation : {len(X.columns)}")

    # Appliquer EXACTEMENT la même standardisation qu'à l'entraînement
    scaler, scaled_columns = load_scaler()
    if scaler is not None and scaled_columns:
        existing = [col for col in scaled_columns if col in X.columns]
        if existing:
            X[existing] = scaler.transform(X[existing])
            print(f"Standardisation appliquée sur {len(existing)} colonnes numériques.")
    else:
        print("Aucun scaler trouvé : prédiction sur valeurs brutes (réentraînez le modèle).")

    # Retourner uniquement les colonnes de caractéristiques (sans Target)
    feature_only_columns = [col for col in feature_columns if col != TARGET_COLUMN]
    return X[feature_only_columns]


if __name__ == "__main__":
    print("Chargement des données...")
    raw_data = load_data()
    print("Prétraitement des données...")
    processed_data = preprocess_data(raw_data)
    print("Division des données en ensembles d'entraînement et de test...")
    X_train, X_test, y_train, y_test = split_data(processed_data)
    print("Prétraitement terminé. Données prêtes pour l'entraînement.")
