import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_PATH = os.path.join(BASE_DIR, "data", "Bank_transaction_scenario1.csv")
MODEL_PATH = os.path.join(BASE_DIR, "models", "fraud_model.h5")
FEATURE_COLUMNS_PATH = os.path.join(BASE_DIR, "models", "feature_columns.json")
SCALER_PATH = os.path.join(BASE_DIR, "models", "scaler.pkl")
