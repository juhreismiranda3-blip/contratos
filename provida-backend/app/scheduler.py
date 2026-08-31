"""
Job periódico: verifica todos os contratos, gera novos alertas de SLA
quando a condição de crítico bate (sync_alerts), grava no banco e dispara
o e-mail automático pro responsável. É o equivalente real ao syncAlerts
que rodava no navegador do usuário logado no protótipo — agora roda no
servidor, sem depender de alguém estar com a tela aberta.
"""
import logging
from datetime import date, datetime

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models import Contract, SLA, ContractAlert, ContractHistoryEntry, User
from app.business_logic import sync_alerts, fmt_month, CRITERIA_LABEL
from app.email_service import send_sla_alert, send_revision_reminder

logger = logging.getLogger("scheduler")

# Avisa quando a revisão está a N dias — repete o aviso nesses três marcos pra não deixar passar batido.
REVISION_REMINDER_DAYS = (30, 7, 1)


def _contract_to_dict(c: Contract) -> dict:
    return {
        "id": c.id, "name": c.name, "owner_id": c.owner_id,
        "owner_name": c.owner.full_name if c.owner else "—",
        "slas": [
            {
                "id": s.id, "name": s.name, "target": s.target, "unit": s.unit,
                "monthly_results": [
                    {"year": r.year, "month": r.month, "compliance_pct": r.compliance_pct}
                    for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))
                ],
            }
            for s in c.slas
        ],
    }


def run_alert_sync(db: Session | None = None):
    owns_session = db is None
    db = db or SessionLocal()
    try:
        contracts = db.query(Contract).filter(Contract.lifecycle_status == "Vigente").all()
        existing_alerts = db.query(ContractAlert).all()

        contracts_dicts = [_contract_to_dict(c) for c in contracts]
        existing_dicts = [{"contract_id": a.contract_id, "sla_id": a.sla_id, "period": a.period} for a in existing_alerts]

        new_alerts = sync_alerts(contracts_dicts, existing_dicts)

        for na in new_alerts:
            alert = ContractAlert(
                contract_id=na["contract_id"], sla_id=na["sla_id"], criteria=na["criteria"],
                status="Pendente", target=na["target"], unit=na["unit"], period=na["period"],
                last_pct=na["last_pct"], manager_id=na["manager_id"], deadline=na["deadline"],
                resend_count=0, send_history=na["send_history"], response=None,
            )
            db.add(alert)
            db.flush()  # garante alert.id antes de usar no e-mail/log

            manager = db.query(User).get(na["manager_id"])
            if manager:
                first_name = manager.full_name.split(" ")[0]
                deadline_str = na["deadline"].strftime("%d/%m/%Y")
                alert_url = f"{settings.APP_BASE_URL}/alertas/{alert.id}"
                try:
                    send_sla_alert(
                        to=manager.email, manager_first_name=first_name, contract_name=na["contract_name"],
                        sla_name=na["sla_name"], period=na["period"], last_pct=na["last_pct"], target=na["target"],
                        criteria_label=CRITERIA_LABEL[na["criteria"]], deadline_str=deadline_str, alert_url=alert_url,
                    )
                    logger.info("Alerta %s criado e e-mail enviado a %s", alert.id, manager.email)
                except Exception:
                    logger.exception("Alerta %s criado mas falhou o envio de e-mail", alert.id)

        db.commit()
        return len(new_alerts)
    finally:
        if owns_session:
            db.close()


def run_revision_reminders(db: Session | None = None):
    """
    Verifica contratos vigentes com revisionDate se aproximando e avisa o
    responsável por e-mail — nos marcos de 30, 7 e 1 dia. Sem isso, a data
    de revisão fica só um campo parado no formulário, sem nunca virar ação.
    """
    owns_session = db is None
    db = db or SessionLocal()
    try:
        today = date.today()
        contracts = db.query(Contract).filter(Contract.lifecycle_status == "Vigente", Contract.revision_date.isnot(None)).all()
        sent = 0
        for c in contracts:
            days_left = (c.revision_date - today).days
            if days_left not in REVISION_REMINDER_DAYS:
                continue

            already_sent_today = db.query(ContractHistoryEntry).filter(
                ContractHistoryEntry.contract_id == c.id,
                ContractHistoryEntry.type == "Lembrete de revisão",
                ContractHistoryEntry.date >= datetime.combine(today, datetime.min.time()),
            ).first()
            if already_sent_today:
                continue

            owner = db.query(User).get(c.owner_id) if c.owner_id else None
            if owner:
                try:
                    send_revision_reminder(
                        to=owner.email, first_name=owner.full_name.split(" ")[0], contract_name=c.name,
                        revision_date_str=c.revision_date.strftime("%d/%m/%Y"), days_left=days_left,
                        contract_url=f"{settings.APP_BASE_URL}/contratos/{c.id}",
                    )
                    sent += 1
                except Exception:
                    logger.exception("Falha ao enviar lembrete de revisão do contrato %s", c.id)

            db.add(ContractHistoryEntry(contract_id=c.id, type="Lembrete de revisão",
                                         description=f"Lembrete de revisão enviado — faltam {days_left} dia(s).", user_name="Sistema"))
        db.commit()
        return sent
    finally:
        if owns_session:
            db.close()


def start_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler()
    scheduler.add_job(
        run_alert_sync, "interval",
        minutes=settings.ALERT_SYNC_INTERVAL_MINUTES,
        id="sync_sla_alerts", replace_existing=True,
    )
    scheduler.add_job(
        run_revision_reminders, "interval",
        hours=24, id="revision_reminders", replace_existing=True,
    )
    scheduler.start()
    logger.info("Scheduler iniciado — alertas a cada %s min, lembretes de revisão 1x/dia.", settings.ALERT_SYNC_INTERVAL_MINUTES)
    return scheduler
