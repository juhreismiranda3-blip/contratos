"""Converte objetos ORM pros dicts simples que business_logic.py consome — mantém as regras de negócio livres de saber o que é SQLAlchemy.

Além dos dicts "crus" usados pela business_logic, este módulo também monta os
payloads prontos pro front (contract_detail_out_dict, alert_full_dict,
request_full_dict): o back devolve tudo já calculado (status do contrato e de
cada SLA, nomes resolvidos, inbox de pendências), pra que o front nunca mais
recalcule as regras de negócio."""
from app.models import Contract, ContractAlert, ContractRequest
from app.business_logic import get_sla_status, get_contract_status, CRITERIA_LABEL


def contract_to_dict(c: Contract) -> dict:
    return {
        "id": c.id, "name": c.name, "owner_id": c.owner_id,
        "lifecycle_status": c.lifecycle_status,
        "involved_sectors": c.involved_sectors or [],
        "participants": [{"user_id": p.user_id, "profile": p.profile} for p in c.participants],
        "acknowledgments": [{"user_id": a.user_id} for a in c.acknowledgments],
        "history": [{"date": h.date} for h in sorted(c.history, key=lambda h: h.date, reverse=True)],
        "slas": [
            {
                "id": s.id, "target": s.target,
                "monthly_results": [
                    {"year": r.year, "month": r.month, "compliance_pct": r.compliance_pct}
                    for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))
                ],
            }
            for s in c.slas
        ],
    }


def alert_to_dict(a: ContractAlert) -> dict:
    return {
        "id": a.id, "contract_id": a.contract_id, "sla_id": a.sla_id, "criteria": a.criteria,
        "status": a.status, "target": a.target, "period": a.period, "last_pct": a.last_pct,
        "deadline": a.deadline, "contract_name": a.contract.name if a.contract else "",
        "manager_name": a.manager.full_name if a.manager else "",
    }


def request_to_dict(r: ContractRequest) -> dict:
    return {
        "id": r.id, "name": r.name, "status": r.status, "supplier": r.supplier,
        "requester_sector": r.requester_sector, "other_sector": r.other_sector,
        "requested_by_name": r.requested_by.full_name if r.requested_by else "",
        "other_area_user_id": r.other_area_user_id,
        "requested_at": r.requested_at,
        "other_sector_approval": r.other_sector_approval or {},
    }


def contract_detail_out_dict(c: Contract) -> dict:
    """
    Monta o payload completo pra tela de detalhe: SLA com status calculado
    (mesma regra do front — get_sla_status), participantes e ciência já
    com o nome resolvido, histórico ordenado do mais recente pro mais antigo.
    """
    slas_for_status = [
        {"target": s.target, "monthly_results": [
            {"year": r.year, "month": r.month, "compliance_pct": r.compliance_pct}
            for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))
        ]}
        for s in c.slas
    ]

    return {
        "id": c.id, "name": c.name, "client": c.client, "supplier": c.supplier,
        "criticality": c.criticality, "objective": c.objective, "owner_id": c.owner_id,
        "owner_name": c.owner.full_name if c.owner else "—",
        "lifecycle_status": c.lifecycle_status, "version": c.version,
        "involved_sectors": c.involved_sectors or [], "document_code": c.document_code,
        "client_sectors": (c.client_sectors or ([c.client] if c.client else [])),
        "supplier_sectors": (c.supplier_sectors or ([c.supplier] if c.supplier else [])),
        "status": get_contract_status(slas_for_status),
        "process_name": c.process_name, "keyword": c.keyword, "meeting_date": c.meeting_date,
        "part1_name": c.part1_name, "part1_location": c.part1_location, "part2_name": c.part2_name,
        "responsibles": c.responsibles or [], "party1_responsibilities": c.party1_responsibilities or [],
        "party2_responsibilities": c.party2_responsibilities or [], "revision_date": c.revision_date,
        "version_history": c.version_history or [],
        "slas": [
            {
                "id": s.id, "name": s.name, "type": s.type, "target": s.target, "unit": s.unit,
                "status": get_sla_status(
                    [{"year": r.year, "month": r.month, "compliance_pct": r.compliance_pct}
                     for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))],
                    s.target,
                ),
                "monthly_results": [
                    {"id": r.id, "year": r.year, "month": r.month, "total": r.total,
                     "within_target": r.within_target, "compliance_pct": r.compliance_pct}
                    for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))
                ],
            }
            for s in c.slas
        ],
        "participants": [
            {"profile": p.profile, "user_id": p.user_id, "user_name": p.user.full_name if p.user else "—"}
            for p in c.participants
        ],
        "acknowledgments": [
            {"profile": a.profile, "user_id": a.user_id, "user_name": a.user.full_name if a.user else "—",
             "acknowledged_at": a.acknowledged_at, "action": a.action}
            for a in c.acknowledgments
        ],
        "non_conformities": [
            {"id": nc.id, "date": nc.date, "description": nc.description, "severity": nc.severity}
            for nc in c.non_conformities
        ],
        "history": [
            {"date": h.date, "type": h.type, "description": h.description, "user_name": h.user_name}
            for h in sorted(c.history, key=lambda h: h.date, reverse=True)
        ],
    }


def alert_full_dict(a: ContractAlert) -> dict:
    """Payload completo do alerta pro front (tela de detalhe): inclui nomes já
    resolvidos, rótulo do critério, histórico de envios e a resposta registrada."""
    return {
        "id": a.id, "contract_id": a.contract_id, "sla_id": a.sla_id,
        "contract_name": a.contract.name if a.contract else "",
        "sla_name": a.sla.name if a.sla else "",
        "criteria": a.criteria, "criteria_label": CRITERIA_LABEL.get(a.criteria, a.criteria),
        "status": a.status, "target": a.target, "unit": a.unit, "period": a.period,
        "last_pct": a.last_pct, "manager_id": a.manager_id,
        "manager_name": a.manager.full_name if a.manager else "",
        "emitted_at": a.emitted_at, "deadline": a.deadline, "resend_count": a.resend_count,
        "send_history": a.send_history or [], "response": a.response,
    }


def request_full_dict(r: ContractRequest, name_of=None) -> dict:
    """Payload completo da solicitação pro front — nomes resolvidos e as duas
    etapas de aprovação (concordância da outra área + aprovação da Qualidade)."""
    name_of = name_of or (lambda _id: None)

    def approval(raw: dict) -> dict:
        raw = raw or {}
        return {
            "approved": raw.get("approved"),
            "by_name": name_of(raw.get("byId")) if raw.get("byId") else None,
            "at": raw.get("at"),
            "comment": raw.get("comment", ""),
        }

    return {
        "id": r.id, "name": r.name, "objective": r.objective, "criticality": r.criticality,
        "supplier": r.supplier, "status": r.status,
        "requester_sector": r.requester_sector, "requested_by_id": r.requested_by_id,
        "requested_by_name": r.requested_by.full_name if r.requested_by else "",
        "other_sector": r.other_sector, "other_area_user_id": r.other_area_user_id,
        "other_area_user_name": r.other_area_user.full_name if r.other_area_user else "",
        "requested_at": r.requested_at,
        "other_sector_approval": approval(r.other_sector_approval),
        "quality_approval": approval(r.quality_approval),
        "resulting_contract_id": r.resulting_contract_id,
    }
