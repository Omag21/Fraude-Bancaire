import sys
sys.path.append(r"C:\Users\Omag\Desktop\Detection_Fraude_Bancaire")

import json
from app.models.predict import predict_from_vector, predict_from_transaction

# Test 1 : Prédiction avec un vecteur de caractéristiques
print("=" * 60)
print("Test 1 : Prédiction avec un vecteur de caractéristiques")
print("=" * 60)

# Charger les colonnes de caractéristiques
with open(r"C:\Users\Omag\Desktop\Detection_Fraude_Bancaire\app\models\feature_columns.json", "r") as f:
    feature_columns = json.load(f)

print(f"Nombre de colonnes : {len(feature_columns)}")
print(f"Colonnes : {feature_columns[:5]}...")  # Afficher les 5 premières colonnes

# Créer un vecteur de test (tous les zéros)
test_vector = [0.0] * len(feature_columns)
prediction = predict_from_vector(test_vector)
print(f"\nPrédiction avec vecteur zéro : {prediction:.4f}")
print(f"Classe estimée : {'Fraude' if prediction > 0.5 else 'Normal'}")

# Test 2 : Prédiction avec une transaction
print("\n" + "=" * 60)
print("Test 2 : Prédiction avec une transaction")
print("=" * 60)

transaction = {
    "ID Clients": 1023,
    "Numero de compte": 851032.0,
    "Type de transaction": "Paiement en ligne",
    "Status operation": "Echoué",
    "Localisation": "Kaolack",
    "Date": "2025-02-10 22:20:00",
    "Montant": 45000.0,
}

prediction = predict_from_transaction(transaction)
print(f"Transaction : {transaction}")
print(f"\nPrédiction : {prediction:.4f}")
print(f"Classe estimée : {'Fraude' if prediction > 0.5 else 'Normal'}")

print("\n" + "=" * 60)
print("Tests terminés avec succès !")
print("=" * 60)
