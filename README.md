# Détection Fraude Bancaire

## Docker

Build de l'image:

```bash
docker build -t fraud-detection-api .
```

Lancer le conteneur:

```bash
docker run --rm -p 8001:8001 fraud-detection-api
```

Avec Docker Compose:

```bash
docker compose up --build
```

Interface disponible sur `http://localhost:8001/`.
État de l'API disponible sur `http://localhost:8001/health`.

Exemple de requête:

```bash
curl -X POST "http://localhost:8001/predict" \
  -H "Content-Type: application/json" \
  -d "{\"id_client\":1023,\"numero_compte\":851032.0,\"type_transaction\":\"Paiement en ligne\",\"status_operation\":\"Echoué\",\"localisation\":\"Kaolack\",\"date\":\"2025-02-10 22:20:00\",\"montant\":45000.0}"
```
