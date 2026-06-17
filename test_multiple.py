import requests
import json
import time
import os

BASE_URL = os.getenv("FRAUD_API_URL", "http://127.0.0.1:8000")

time.sleep(1)

print("=" * 70)
print("Test complet de l'API Fraud Detection - Détection de Fraude Bancaire")
print("=" * 70)

# Ensemble de transactions de test
test_transactions = [
    {
        "name": "Transaction normale - Paiement en ligne validé",
        "data": {
            "id_client": 1013,
            "numero_compte": 851301.0,
            "type_transaction": "Paiement électronique",
            "status_operation": "Validé",
            "localisation": "Thiès",
            "date": "2025-02-10 03:30:00",
            "montant": 200000.0,
        }
    },
    {
        "name": "Transaction suspecte - ATM échoué",
        "data": {
            "id_client": 543,
            "numero_compte": 85453.0,
            "type_transaction": "ATM",
            "status_operation": "Echoué",
            "localisation": "Tambacounda",
            "date": "2025-02-10 17:00:00",
            "montant": 18000.0,
        }
    },
    {
        "name": "Montant élevé - Saint Louis",
        "data": {
            "id_client": 10350,
            "numero_compte": 8501053.0,
            "type_transaction": "Paiement électronique",
            "status_operation": "Validé",
            "localisation": "Saint Louis",
            "date": "2025-02-06 15:30:00",
            "montant": 720000.0,
        }
    }
]

# Test chaque transaction
for i, test in enumerate(test_transactions, 1):
    print(f"\n[Test {i}] {test['name']}")
    print("-" * 70)
    
    try:
        response = requests.post(f"{BASE_URL}/predict", json=test['data'])
        
        if response.status_code == 200:
            result = response.json()
            prob = result.get("fraud_probability", 0)
            is_fraud = result.get("is_fraud", False)
            
            status = "🚨 FRAUDE DÉTECTÉE" if is_fraud else "✅ TRANSACTION NORMALE"
            print(f"  Statut : {status}")
            print(f"  Probabilité de fraude : {prob:.2%}")
            print(f"  Montant : {test['data']['montant']:,.0f} XOF")
            print(f"  Localisation : {test['data']['localisation']}")
        else:
            print(f"  ✗ Erreur HTTP {response.status_code}")
    except Exception as e:
        print(f"  ✗ Erreur de connexion : {e}")

print("\n" + "=" * 70)
print("✅ Tous les tests sont terminés !")
print("=" * 70)
