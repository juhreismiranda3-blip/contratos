from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Contract, ContractParticipant, ContractAcknowledgment, NonConformity, ContractHistoryEntry, SLA, MonthlyResult
from app.schemas import ContractOut, ContractDetailOut, ContractCreate, ContractFillIn, NonConformityCreate, SLACreate, MonthlyResultCreate
from app.security import get_current_user, is_manager_profile
from app.business_logic import get_contract_status
from app.serializers import contract_to_dict, contract_detail_out_dict

router = APIRouter(prefix="/contracts", tags=["contracts"])


def _visible_contracts_query(db: Session, current: User):
    """Equivalente a visibleContracts() do front — RLS aplicado em Python até vocês migrarem pra RLS nativo do Postgres."""
    query = db.query(Contract)
    if not is_manager_profile(current):
        return query
    all_contracts = query.all()
    visible_ids = [
        c.id for c in all_contracts
        if c.owner_id == current.id
        or any(p.user_id == current.id for p in c.participants)
        or current.setor_principal in (c.involved_sectors or [])
    ]
    return db.query(Contract).filter(Contract.id.in_(visible_ids))


@router.get("")
def list_contracts(published_only: bool = True, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Devolve o payload completo de cada contrato (SLAs com status calculado,
    participantes, ciência, histórico) — o mesmo shape do detalhe — pra que o
    front nunca precise recalcular status nem buscar contrato por contrato."""
    q = _visible_contracts_query(db, current)
    if published_only:
        q = q.filter(Contract.lifecycle_status != "Aguardando preenchimento")
    return [contract_detail_out_dict(c) for c in q.order_by(Contract.created_at.desc()).all()]


@router.post("", response_model=ContractOut, status_code=status.HTTP_201_CREATED)
def create_contract(payload: ContractCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Elaboração direta (atalho da Qualidade/Administrador) — não passa pelo fluxo de solicitação/concordância.

    Um contrato intersetorial pode envolver vários setores cliente e vários setores fornecedor.
    A Qualidade entra automaticamente pelo perfil de quem cadastra (não é um campo do formulário)."""
    if is_manager_profile(current):
        raise HTTPException(status_code=403, detail="Gestor solicita contrato via /contract-requests; cadastro direto é só da Qualidade/Administrador.")
    owner = db.query(User).get(payload.owner_id)
    if not owner:
        raise HTTPException(status_code=404, detail="Responsável não encontrado.")

    client_sectors = [s for s in (payload.client_sectors or []) if s]
    supplier_sectors = [s for s in (payload.supplier_sectors or []) if s]
    if not client_sectors:
        raise HTTPException(status_code=400, detail="Selecione ao menos um setor cliente.")
    involved = list(dict.fromkeys(client_sectors + supplier_sectors))  # união preservando ordem

    contract = Contract(
        name=payload.name,
        client=", ".join(client_sectors), supplier=", ".join(supplier_sectors),
        client_sectors=client_sectors, supplier_sectors=supplier_sectors,
        criticality=payload.criticality, objective=payload.objective, owner_id=owner.id,
        lifecycle_status=payload.status or "Rascunho", involved_sectors=involved,
    )
    db.add(contract)
    db.flush()

    # Participantes (responsáveis pela ciência): dono + selecionados do lado cliente/fornecedor,
    # e a Qualidade automaticamente (perfil de quem cadastra). Dedup por (usuário, perfil).
    seen = set()
    participants = [(owner.id, "Cliente")]
    participants += [(uid, "Cliente") for uid in (payload.science_client_ids or [])]
    participants += [(uid, "Fornecedor") for uid in (payload.science_supplier_ids or [])]
    participants += [(current.id, "Qualidade")]
    for uid, profile in participants:
        if not uid or (uid, profile) in seen or not db.query(User).get(uid):
            continue
        seen.add((uid, profile))
        db.add(ContractParticipant(contract_id=contract.id, profile=profile, user_id=uid))

    db.add(ContractHistoryEntry(contract_id=contract.id, type="Criação", description="Contrato cadastrado no sistema.", user_name=current.full_name))
    db.commit()
    db.refresh(contract)
    return contract


@router.get("/{contract_id}", response_model=ContractDetailOut)
def get_contract(contract_id: str, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    contract = _visible_contracts_query(db, current).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contrato não encontrado ou fora do seu acesso.")
    return contract_detail_out_dict(contract)


@router.post("/{contract_id}/fill", response_model=ContractOut)
def fill_contract(contract_id: str, payload: ContractFillIn, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Formulário pós-aprovação — só o dono (solicitante original) pode preencher."""
    contract = db.query(Contract).get(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contrato não encontrado.")
    if contract.owner_id != current.id:
        raise HTTPException(status_code=403, detail="Só o responsável pelo contrato pode preencher o documento.")
    if contract.lifecycle_status != "Aguardando preenchimento":
        raise HTTPException(status_code=400, detail="Este contrato já foi publicado.")

    for field, value in payload.model_dump(exclude={"document_code"}).items():
        setattr(contract, field, value)
    contract.document_code = payload.document_code or _generate_doc_code(payload.part1_name)
    contract.lifecycle_status = "Vigente"
    contract.version_history = [{"version": "01", "description": "Elaboração do documento", "date": datetime.utcnow().date().isoformat()}]

    db.add(ContractHistoryEntry(contract_id=contract.id, type="Publicação",
                                 description="Documento preenchido e contrato publicado.", user_name=current.full_name))
    db.commit()
    db.refresh(contract)
    return contract


def _generate_doc_code(part1_name: str) -> str:
    initials = "".join(w[0] for w in part1_name.split()).upper()[:4] or "XX"
    return f"MP.{initials}-DOC.01"


@router.post("/{contract_id}/non-conformities", status_code=status.HTTP_201_CREATED)
def add_non_conformity(contract_id: str, payload: NonConformityCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    contract = db.query(Contract).get(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contrato não encontrado.")
    nc = NonConformity(contract_id=contract_id, date=payload.date, description=payload.description, severity=payload.severity)
    db.add(nc)
    db.add(ContractHistoryEntry(contract_id=contract_id, type="Não conformidade", description=payload.description, user_name=current.full_name))
    db.commit()
    return {"ok": True}


@router.post("/{contract_id}/acknowledge", status_code=status.HTTP_201_CREATED)
def acknowledge(contract_id: str, profile: str, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Registrar ciência — só quem é participante nomeado naquele perfil pode confirmar."""
    contract = db.query(Contract).get(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contrato não encontrado.")
    is_participant = any(p.user_id == current.id and p.profile == profile for p in contract.participants)
    if not is_participant:
        raise HTTPException(status_code=403, detail="Você não é participante deste contrato nesse perfil.")
    already = any(a.user_id == current.id for a in contract.acknowledgments)
    if already:
        raise HTTPException(status_code=400, detail="Ciência já registrada.")

    db.add(ContractAcknowledgment(contract_id=contract_id, profile=profile, user_id=current.id))
    db.add(ContractHistoryEntry(contract_id=contract_id, type="Ciência",
                                 description=f"{current.full_name} registrou ciência ({profile}).", user_name=current.full_name))
    db.commit()
    return {"ok": True}


@router.post("/{contract_id}/slas", response_model=dict, status_code=status.HTTP_201_CREATED)
def add_sla(contract_id: str, payload: SLACreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Cadastrar um novo SLA é do gestor responsável pelo contrato (ou da Qualidade/Administrador)."""
    contract = db.query(Contract).get(contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contrato não encontrado.")
    if is_manager_profile(current) and contract.owner_id != current.id:
        raise HTTPException(status_code=403, detail="Apenas o responsável pelo contrato (ou a Qualidade) cadastra SLA.")
    sla = SLA(contract_id=contract_id, name=payload.name, type=payload.type, target=payload.target, unit=payload.unit)
    db.add(sla)
    db.commit()
    db.refresh(sla)
    return {"id": sla.id}


@router.post("/slas/{sla_id}/results", status_code=status.HTTP_201_CREATED)
def add_monthly_result(sla_id: str, payload: MonthlyResultCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Registrar o resultado do mês é rotina do gestor responsável — ele tem o dado, não precisa passar pela Qualidade."""
    sla = db.query(SLA).get(sla_id)
    if not sla:
        raise HTTPException(status_code=404, detail="SLA não encontrado.")
    if is_manager_profile(current) and sla.contract.owner_id != current.id:
        raise HTTPException(status_code=403, detail="Apenas o responsável por este contrato registra resultado mensal.")
    compliance_pct = round((payload.within_target / payload.total) * 100, 1) if payload.total else 0
    db.add(MonthlyResult(sla_id=sla_id, year=payload.year, month=payload.month,
                          total=payload.total, within_target=payload.within_target, compliance_pct=compliance_pct))
    db.commit()
    return {"compliance_pct": compliance_pct}
