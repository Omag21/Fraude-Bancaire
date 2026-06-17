import requests
import json
import time
import os

BASE_URL = os.getenv("FRAUD_API_URL", "http://127.0.0.1:8000")

time.sleep(2)  # Attendez que l'API soit prête

print("=" * 60)
print("Test final de l'API Fraud Detection")
print("=" * 60)

# Test avec une transaction
transaction = {
    "id_client": 1023,
    "numero_compte": 851032.0,
    "type_transaction": "Paiement en ligne",
    "status_operation": "Echoué",
    "localisation": "Kaolack",
    "date": "2025-02-10 22:20:00",
    "montant": 45000.0,
}

print("\nTest : Prédiction avec transaction")
print(f"Transaction : {json.dumps(transaction, indent=2, ensure_ascii=False)}\n")

try:
    response = requests.post(f"{BASE_URL}/predict", json=transaction)
    print(f"Statut HTTP : {response.status_code}")
    print(f"Réponse : {json.dumps(response.json(), indent=2, ensure_ascii=False)}")
    
    if response.status_code == 200:
        result = response.json()
        prob = result.get("fraud_probability", 0)
        is_fraud = result.get("is_fraud", False)
        print(f"\n✓ Prédiction réussie !")
        print(f"  - Probabilité de fraude : {prob:.2%}")
        print(f"  - Classification : {'FRAUDE' if is_fraud else 'NORMAL'}")
    else:
        print(f"\n✗ Erreur {response.status_code}")
except Exception as e:
    print(f"✗ Erreur de connexion : {e}")

print("\n" + "=" * 60)
