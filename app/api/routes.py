from typing import Union

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.models.predict import predict_from_transaction, predict_from_vector

router = APIRouter()


class TransactionFeatures(BaseModel):
    id_client: int
    numero_compte: float
    type_transaction: str
    status_operation: str
    localisation: str
    date: str
    montant: float


@router.post("/predict")
def make_prediction(payload: Union[list[float], TransactionFeatures]):
    try:
        if isinstance(payload, list):
            result = predict_from_vector(payload)
        else:
            result = predict_from_transaction({
                "ID Clients": payload.id_client,
                "Numero de compte": payload.numero_compte,
                "Type de transaction": payload.type_transaction,
                "Status operation": payload.status_operation,
                "Localisation": payload.localisation,
                "Date": payload.date,
                "Montant": payload.montant,
            })
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {
        "fraud_probability": result,
        "is_fraud": result > 0.5,
    }
