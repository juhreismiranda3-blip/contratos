"""
Regras de negócio — porte direto das funções puras já validadas no
protótipo React (getSLAStatus, getContractStatus, computeAlertCondition,
derivePendencias). São funções sem efeito colateral: recebem dados,
devolvem dados. Isso é o que faz elas serem seguras de portar de
JavaScript pra Python sem reinventar a lógica.
"""
from datetime import datetime, date, timedelta
from dataclasses import dataclass, field
from typing import Optional

CRITERIA_LABEL = {
    "ambos": "Crítico mensal + recorrência",
    "critico_mensal": "Resultado crítico no mês",
    "recorrencia_3meses": "Recorrência (3 meses)",
}

MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


def fmt_month(year: int, month: int) -> str:
    return f"{MESES[month - 1]}/{str(year)[2:]}"


def get_sla_status(monthly_results: list[dict], target: float) -> str:
    """monthly_results: lista ordenada por (year, month) de {year, month, compliance_pct}."""
    if not monthly_results:
        return "Bom"
    last = monthly_results[-1]["compliance_pct"]
    last3 = monthly_results[-3:]
    recorrencia = len(last3) == 3 and all(m["compliance_pct"] < target for m in last3)
    if last < 80 or recorrencia:
        return "Crítico"
    if 80 <= last <= 90:
        return "Atenção"
    return "Bom"


def get_contract_status(slas: list[dict]) -> str:
    """slas: lista de {monthly_results, target}."""
    statuses = [get_sla_status(s["monthly_results"], s["target"]) for s in slas]
    if "Crítico" in statuses:
        return "Crítico"
    if "Atenção" in statuses:
        return "Atenção"
    return "Bom"


def compute_alert_condition(monthly_results: list[dict], target: float) -> Optional[dict]:
    """Espelha computeAlertCondition do front — mesma regra que decide status Crítico."""
    if not monthly_results:
        return None
    last = monthly_results[-1]
    last3 = monthly_results[-3:]
    critico_mensal = last["compliance_pct"] < 80
    recorrencia = len(last3) == 3 and all(m["compliance_pct"] < target for m in last3)
    if not critico_mensal and not recorrencia:
        return None
    criteria = "ambos" if (critico_mensal and recorrencia) else ("critico_mensal" if critico_mensal else "recorrencia_3meses")
    return {
        "criteria": criteria,
        "period": fmt_month(last["year"], last["month"]),
        "last_pct": last["compliance_pct"],
    }


def _as_date(value, fallback: date) -> date:
    """A ContractHistoryEntry.date vem como datetime; requested_at idem; normaliza pra date antes de subtrair."""
    if value is None:
        return fallback
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, str):
        return datetime.fromisoformat(value).date()
    return value


@dataclass
class Pendencia:
    id: str
    kind: str  # alerta | ciencia | concordancia | aprovacao | preencher
    contract_id: Optional[str]
    contract_name: str
    badge: str
    detail: str
    owner_name: Optional[str]
    days_info: str
    overdue: bool
    priority: float
    cta_label: str
    ref_id: Optional[str] = None


def derive_pendencias(user, contracts: list[dict], alerts: list[dict], requests: list[dict], is_manager_profile) -> list[Pendencia]:
    """
    Porte direto de derivePendencias do front: o mesmo inbox unificado,
    calculado a partir do mesmo conjunto de regras — alerta de SLA,
    ciência pendente, concordância de outra área, aprovação da Qualidade,
    e preenchimento do documento após aprovação.
    """
    today = date.today()
    items: list[Pendencia] = []

    # Escopo: RLS equivalente — dono, participante nomeado, ou setor principal envolvido.
    if is_manager_profile(user):
        scope = [c for c in contracts if c["owner_id"] == user["id"]
                 or any(p["user_id"] == user["id"] for p in c["participants"])
                 or user["setor_principal"] in c["involved_sectors"]]
    else:
        scope = contracts
    scope_ids = {c["id"] for c in scope}

    for a in alerts:
        if a["status"] != "Pendente" or a["contract_id"] not in scope_ids:
            continue
        deadline = a["deadline"].date() if isinstance(a["deadline"], datetime) else a["deadline"]
        diff_days = (deadline - today).days
        overdue = diff_days < 0
        days_info = (f"Vencido há {abs(diff_days)} dia(s)" if overdue
                     else "Vence hoje" if diff_days == 0
                     else f"Vence em {diff_days} dia(s)")
        priority = {"ambos": 0, "critico_mensal": 1, "recorrencia_3meses": 2}[a["criteria"]]
        items.append(Pendencia(
            id=f"alerta:{a['id']}", kind="alerta", ref_id=a["id"], contract_id=a["contract_id"],
            contract_name=a["contract_name"], badge=CRITERIA_LABEL[a["criteria"]],
            detail=f"Cumprimento: {a['last_pct']}% · Meta: {a['target']}%",
            owner_name=a["manager_name"], days_info=days_info, overdue=overdue,
            priority=priority, cta_label="Responder alerta",
        ))

    for c in scope:
        mine = [p for p in c["participants"] if p["user_id"] == user["id"]]
        acked = any(a["user_id"] == user["id"] for a in c["acknowledgments"])
        if c["lifecycle_status"] == "Aguardando preenchimento":
            continue
        if mine and not acked:
            status = get_contract_status(c["slas"])
            reason = "Resultado mensal abaixo da meta" if status != "Bom" else "Nova versão do contrato disponível"
            ref_date = _as_date(c["history"][0]["date"] if c["history"] else None, today)
            days_pending = max(0, (today - ref_date).days)
            items.append(Pendencia(
                id=f"ciencia:{c['id']}", kind="ciencia", contract_id=c["id"], contract_name=c["name"],
                badge="Ciência", detail=reason, owner_name=None,
                days_info=f"Pendente há {days_pending} dia(s)", overdue=False, priority=3,
                cta_label="Tomar ciência",
            ))

    for c in scope:
        if c["lifecycle_status"] == "Aguardando preenchimento" and c["owner_id"] == user["id"]:
            ref_date = _as_date(c["history"][0]["date"] if c["history"] else None, today)
            days_pending = max(0, (today - ref_date).days)
            items.append(Pendencia(
                id=f"preencher:{c['id']}", kind="preencher", contract_id=c["id"], contract_name=c["name"],
                badge="Preencher", detail="Aprovado pela Qualidade — preencha o documento completo do contrato.",
                owner_name=None, days_info=f"Aprovado há {days_pending} dia(s)", overdue=False,
                priority=0.5, cta_label="Preencher contrato",
            ))

    for r in requests:
        if r["status"] == "Aguardando concordância" and r["other_area_user_id"] == user["id"]:
            days_pending = max(0, (today - _as_date(r["requested_at"], today)).days)
            items.append(Pendencia(
                id=f"concordancia:{r['id']}", kind="concordancia", ref_id=r["id"], contract_id=None,
                contract_name=r["name"], badge="Concordância",
                detail=f"Solicitado por {r['requested_by_name']} · fornecedor {r['supplier']}",
                owner_name=None, days_info=f"Solicitado há {days_pending} dia(s)", overdue=False,
                priority=1.5, cta_label="Analisar solicitação",
            ))
        if r["status"] == "Aguardando aprovação da Qualidade" and not is_manager_profile(user):
            ref = r["other_sector_approval"].get("at") or r["requested_at"]
            days_pending = max(0, (today - _as_date(ref, today)).days)
            items.append(Pendencia(
                id=f"aprovacao:{r['id']}", kind="aprovacao", ref_id=r["id"], contract_id=None,
                contract_name=r["name"], badge="Aprovação",
                detail=f"{r['requester_sector']} + {r['other_sector']} · concordância já registrada",
                owner_name=None, days_info=f"Aguardando há {days_pending} dia(s)", overdue=False,
                priority=1.5, cta_label="Analisar solicitação",
            ))

    return sorted(items, key=lambda p: (p.priority, not p.overdue))


def sync_alerts(contracts: list[dict], existing_alerts: list[dict]) -> list[dict]:
    """
    Verifica cada SLA de cada contrato; se a condição de crítico bate e ainda
    não existe alerta para esse contrato+SLA+período, cria um novo — nunca
    duplica. Roda periodicamente (ver scheduler.py) em vez de recalcular a
    cada request.
    """
    existing_keys = {(a["contract_id"], a["sla_id"], a["period"]) for a in existing_alerts}
    new_alerts = []
    for c in contracts:
        for s in c["slas"]:
            cond = compute_alert_condition(s["monthly_results"], s["target"])
            if not cond:
                continue
            key = (c["id"], s["id"], cond["period"])
            if key in existing_keys:
                continue
            new_alerts.append({
                "contract_id": c["id"], "sla_id": s["id"], "contract_name": c["name"], "sla_name": s["name"],
                "criteria": cond["criteria"], "status": "Pendente", "target": s["target"], "unit": s["unit"],
                "period": cond["period"], "last_pct": cond["last_pct"], "manager_id": c["owner_id"],
                "manager_name": c["owner_name"],
                "emitted_at": datetime.utcnow(), "deadline": datetime.utcnow() + timedelta(days=3),
                "resend_count": 0,
                "send_history": [{"date": datetime.utcnow().isoformat(), "note": f"E-mail enviado a {c['owner_name']}."}],
                "response": None,
            })
    return new_alerts
