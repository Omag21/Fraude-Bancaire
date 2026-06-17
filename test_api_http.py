import requests
import json
import time
import os

# URL de base de l'API
BASE_URL = os.getenv("FRAUD_API_URL", "http://127.0.0.1:8000")
FEATURE_COLUMNS_PATH = os.path.join("app", "models", "feature_columns.json")

# Attendez un peu que le serveur démarre
time.sleep(2)

print("=" * 60)
print("Test de l'API Fraud Detection")
print("=" * 60)

# Test 1 : Vérifier le statut de l'API
print("\n1. Test du point d'entrée principal (GET /)")
try:
    response = requests.get(f"{BASE_URL}/")
    print(f"   Statut : {response.status_code}")
    print(f"   Réponse : {response.json()}")
except Exception as e:
    print(f"   Erreur : {e}")

# Test 2 : Prédiction avec un vecteur de caractéristiques
print("\n2. Test de prédiction avec un vecteur (POST /predict)")
with open(FEATURE_COLUMNS_PATH, "r", encoding="utf-8") as file:
    feature_columns = json.load(file)
test_vector = [0.0] * len(feature_columns)
try:
    response = requests.post(f"{BASE_URL}/predict", json=test_vector)
    print(f"   Statut : {response.status_code}")
    result = response.json()
    print(f"   Réponse : {json.dumps(result, indent=2)}")
except Exception as e:
    print(f"   Erreur : {e}")

# Test 3 : Prédiction avec une transaction
print("\n3. Test de prédiction avec une transaction (POST /predict)")
transaction = {
    "id_client": 1023,
    "numero_compte": 851032.0,
    "type_transaction": "Paiement en ligne",
    "status_operation": "Echoué",
    "localisation": "Kaolack",
    "date": "2025-02-10 22:20:00",
    "montant": 45000.0,
}
try:
    response = requests.post(f"{BASE_URL}/predict", json=transaction)
    print(f"   Statut : {response.status_code}")
    result = response.json()
    print(f"   Réponse : {json.dumps(result, indent=2)}")
except Exception as e:
    print(f"   Erreur : {e}")

# Test 4 : Prédiction avec une autre transaction suspecte
print("\n4. Test de prédiction avec une transaction suspecte (POST /predict)")
transaction2 = {
    "id_client": 543,
    "numero_compte": 85453.0,
    "type_transaction": "ATM",
    "status_operation": "Echoué",
    "localisation": "Tambacounda",
    "date": "2025-02-10 17:00:00",
    "montant": 18000.0,
}
try:
    response = requests.post(f"{BASE_URL}/predict", json=transaction2)
    print(f"   Statut : {response.status_code}")
    result = response.json()
    print(f"   Réponse : {json.dumps(result, indent=2)}")
except Exception as e:
    print(f"   Erreur : {e}")

print("\n" + "=" * 60)
print("Tests terminés !")
print("=" * 60)
