from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, ContractRequest, Contract, ContractParticipant, ContractHistoryEntry
from app.schemas import ContractRequestCreate, ContractRequestDecision
from app.security import get_current_user, is_manager_profile
from app.config import settings
from app.email_service import send_contract_request_concordancia, send_contract_request_aprovacao, send_contract_approved
from app.serializers import request_full_dict

router = APIRouter(prefix="/contract-requests", tags=["contract-requests"])


def _name_resolver(db: Session):
    """Mapa id -> nome, pra resolver quem concordou/aprovou nos payloads."""
    names = {u.id: u.full_name for u in db.query(User.id, User.full_name).all()}
    return lambda uid: names.get(uid)


@router.get("")
def list_requests(mine_only: bool = False, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    q = db.query(ContractRequest)
    if mine_only:
        q = q.filter(ContractRequest.requested_by_id == current.id)
    name_of = _name_resolver(db)
    return [request_full_dict(r, name_of) for r in q.order_by(ContractRequest.requested_at.desc()).all()]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_request(payload: ContractRequestCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    other_user = db.query(User).get(payload.other_area_user_id)
    if not other_user:
        raise HTTPException(status_code=404, detail="Responsável da outra área não encontrado.")

    req = ContractRequest(
        name=payload.name, objective=payload.objective, criticality=payload.criticality, supplier=payload.supplier,
        requester_sector=current.setor_principal, requested_by_id=current.id,
        other_sector=other_user.setor_principal, other_area_user_id=other_user.id,
        status="Aguardando concordância",
    )
    db.add(req)
    db.commit()
    db.refresh(req)

    try:
        send_contract_request_concordancia(
            to=other_user.email, first_name=other_user.full_name.split(" ")[0], request_name=req.name,
            requester_name=current.full_name, supplier=req.supplier,
            request_url=f"{settings.APP_BASE_URL}/solicitacoes/{req.id}",
        )
    except Exception:
        pass

    return request_full_dict(req, _name_resolver(db))


@router.get("/{request_id}")
def get_request(request_id: str, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    req = db.query(ContractRequest).get(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    return request_full_dict(req, _name_resolver(db))


@router.post("/{request_id}/decide")
def decide(request_id: str, decision: str, payload: ContractRequestDecision,
           db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """decision: concordar | recusar | aprovar | rejeitar"""
    req = db.query(ContractRequest).get(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")

    if decision in ("concordar", "recusar"):
        if req.status != "Aguardando concordância" or req.other_area_user_id != current.id:
            raise HTTPException(status_code=403, detail="Você não pode decidir esta etapa.")
        req.other_sector_approval = {"approved": decision == "concordar", "byId": current.id,
                                      "at": datetime.utcnow().isoformat(), "comment": payload.comment}
        if decision == "concordar":
            req.status = "Aguardando aprovação da Qualidade"
            quality_users = db.query(User).filter(User.access_profile == "Gestão da Qualidade", User.status == "Ativo").all()
            for qu in quality_users:
                try:
                    send_contract_request_aprovacao(to=qu.email, first_name=qu.full_name.split(" ")[0],
                                                      request_name=req.name, request_url=f"{settings.APP_BASE_URL}/solicitacoes/{req.id}")
                except Exception:
                    pass
        else:
            req.status = "Rejeitado"

    elif decision in ("aprovar", "rejeitar"):
        if req.status != "Aguardando aprovação da Qualidade" or is_manager_profile(current):
            raise HTTPException(status_code=403, detail="Você não pode decidir esta etapa.")
        req.quality_approval = {"approved": decision == "aprovar", "byId": current.id,
                                 "at": datetime.utcnow().isoformat(), "comment": payload.comment}
        if decision == "aprovar":
            req.status = "Aprovado"
            contract = Contract(
                name=req.name, client=req.requester_sector, supplier=req.supplier, criticality=req.criticality,
                objective=req.objective, owner_id=req.requested_by_id, lifecycle_status="Aguardando preenchimento",
                involved_sectors=[req.requester_sector, req.other_sector],
                client_sectors=[req.requester_sector], supplier_sectors=[req.other_sector],
                part1_name=req.requester_sector, part2_name=req.other_sector, process_name=req.name,
            )
            db.add(contract)
            db.flush()
            db.add_all([
                ContractParticipant(contract_id=contract.id, profile="Cliente", user_id=req.requested_by_id),
                ContractParticipant(contract_id=contract.id, profile="Outra Área", user_id=req.other_area_user_id),
                ContractParticipant(contract_id=contract.id, profile="Qualidade", user_id=current.id),
            ])
            db.add(ContractHistoryEntry(contract_id=contract.id, type="Aprovação",
                                         description="Solicitação aprovada pela Qualidade — aguardando preenchimento do documento.",
                                         user_name=current.full_name))
            req.resulting_contract_id = contract.id

            requester = db.query(User).get(req.requested_by_id)
            if requester:
                try:
                    send_contract_approved(to=requester.email, first_name=requester.full_name.split(" ")[0],
                                            contract_name=req.name, fill_url=f"{settings.APP_BASE_URL}/contratos/{contract.id}")
                except Exception:
                    pass
        else:
            req.status = "Rejeitado"
    else:
        raise HTTPException(status_code=400, detail="Decisão inválida.")

    db.commit()
    db.refresh(req)
    return request_full_dict(req, _name_resolver(db))
