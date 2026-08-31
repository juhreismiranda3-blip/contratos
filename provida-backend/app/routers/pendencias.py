from dataclasses import asdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Contract, ContractAlert, ContractRequest
from app.security import get_current_user
from app.business_logic import derive_pendencias
from app.serializers import contract_to_dict, alert_to_dict, request_to_dict

router = APIRouter(prefix="/pendencias", tags=["pendencias"])


def _is_manager_dict(user: dict) -> bool:
    return user["access_profile"] == "Usuário comum"


@router.get("")
def list_pendencias(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """O mesmo inbox unificado do protótipo (alerta + ciência + concordância + aprovação + preencher), agora vindo do banco."""
    user_dict = {"id": current.id, "setor_principal": current.setor_principal, "access_profile": current.access_profile}
    contracts = [contract_to_dict(c) for c in db.query(Contract).all()]
    alerts = [alert_to_dict(a) for a in db.query(ContractAlert).all()]
    requests = [request_to_dict(r) for r in db.query(ContractRequest).all()]

    items = derive_pendencias(user_dict, contracts, alerts, requests, is_manager_profile=_is_manager_dict)
    return [asdict(p) for p in items]
