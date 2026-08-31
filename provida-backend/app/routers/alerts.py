from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, ContractAlert, ContractHistoryEntry
from app.schemas import AlertResponseIn
from app.security import get_current_user, is_manager_profile
from app.config import settings
from app.email_service import send_sla_alert, send_alert_response_notification
from app.business_logic import CRITERIA_LABEL
from app.serializers import alert_full_dict

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("")
def list_alerts(status_filter: str | None = None, contract_id: str | None = None,
                 db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    q = db.query(ContractAlert)
    if status_filter:
        q = q.filter(ContractAlert.status == status_filter)
    if contract_id:
        q = q.filter(ContractAlert.contract_id == contract_id)
    return [alert_full_dict(a) for a in q.order_by(ContractAlert.emitted_at.desc()).all()]


@router.get("/{alert_id}")
def get_alert(alert_id: str, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    alert = db.query(ContractAlert).get(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")
    return alert_full_dict(alert)


@router.post("/{alert_id}/resend", status_code=status.HTTP_204_NO_CONTENT)
def resend(alert_id: str, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if is_manager_profile(current):
        raise HTTPException(status_code=403, detail="Apenas Gestão da Qualidade/Administrador reenvia alerta.")
    alert = db.query(ContractAlert).get(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")

    alert.resend_count += 1
    alert.send_history = [*alert.send_history, {"date": datetime.utcnow().isoformat(), "note": f"Reenvio manual do alerta por {current.full_name}."}]
    db.commit()

    manager = db.query(User).get(alert.manager_id)
    if manager:
        try:
            send_sla_alert(
                to=manager.email, manager_first_name=manager.full_name.split(" ")[0],
                contract_name=alert.contract.name, sla_name=alert.sla.name, period=alert.period,
                last_pct=alert.last_pct, target=alert.target,
                criteria_label=CRITERIA_LABEL.get(alert.criteria, alert.criteria), deadline_str=alert.deadline.strftime("%d/%m/%Y"),
                alert_url=f"{settings.APP_BASE_URL}/alertas/{alert.id}",
            )
        except Exception:
            pass  # reenvio já foi registrado no histórico; falha de e-mail não deve quebrar a resposta da API


@router.post("/{alert_id}/respond")
def respond(alert_id: str, payload: AlertResponseIn, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    alert = db.query(ContractAlert).get(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")
    if alert.status != "Pendente":
        raise HTTPException(status_code=400, detail="Este alerta já foi respondido.")

    alert.status = "Respondido"
    alert.response = {
        "opinion": payload.opinion, "decision": payload.decision, "action": payload.action,
        "actionDeadline": payload.action_deadline.isoformat() if payload.action_deadline else None,
        "observations": payload.observations, "recipientIds": payload.recipient_ids,
        "respondedById": current.id, "respondedAt": datetime.utcnow().isoformat(),
    }
    db.add(ContractHistoryEntry(contract_id=alert.contract_id, type="Alerta respondido",
                                 description=f"Resposta registrada para o alerta de {alert.sla.name}.", user_name=current.full_name))
    db.commit()
    db.refresh(alert)

    recipients = db.query(User).filter(User.id.in_(payload.recipient_ids)).all()
    for u in recipients:
        try:
            send_alert_response_notification(
                to=u.email, first_name=u.full_name.split(" ")[0], contract_name=alert.contract.name,
                sla_name=alert.sla.name, decision=payload.decision, opinion=payload.opinion,
                responded_by_name=current.full_name, contract_url=f"{settings.APP_BASE_URL}/contratos/{alert.contract_id}",
            )
        except Exception:
            pass

    return alert_full_dict(alert)
