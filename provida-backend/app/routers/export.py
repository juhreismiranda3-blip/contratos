"""Exportação dos dados para uma planilha Excel (.xlsx).

O banco continua sendo a fonte de verdade; este endpoint gera, sob demanda,
uma planilha com uma aba por tipo de informação — o "botão Exportar para Excel"
do front. Só Gestão da Qualidade / Administrador pode exportar.
"""
from datetime import datetime
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Contract, ContractAlert, ContractRequest
from app.security import get_current_user
from app.business_logic import get_sla_status, get_contract_status, CRITERIA_LABEL

router = APIRouter(prefix="/export", tags=["export"])

HEADER_FILL = PatternFill(start_color="0E4F42", end_color="0E4F42", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True)


def _sheet(wb, title, headers, rows):
    ws = wb.create_sheet(title=title)
    ws.append(headers)
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
    for r in rows:
        ws.append(r)
    # largura automática simples
    for i, _ in enumerate(headers, start=1):
        col = get_column_letter(i)
        longest = max([len(str(headers[i - 1]))] + [len(str(row[i - 1])) for row in rows if i - 1 < len(row)] or [0])
        ws.column_dimensions[col].width = min(60, max(12, longest + 2))
    ws.freeze_panes = "A2"
    return ws


def _fmt(d):
    if d is None:
        return ""
    if isinstance(d, datetime):
        return d.strftime("%d/%m/%Y %H:%M")
    return str(d)


@router.get("/excel")
def export_excel(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if current.access_profile not in ("Gestão da Qualidade", "Administrador"):
        raise HTTPException(status_code=403, detail="Apenas Gestão da Qualidade/Administrador pode exportar.")

    contracts = db.query(Contract).all()
    alerts = db.query(ContractAlert).all()
    requests = db.query(ContractRequest).all()
    users = db.query(User).order_by(User.full_name).all()

    wb = Workbook()
    wb.remove(wb.active)  # remove a aba padrão vazia

    # Contratos
    _sheet(wb, "Contratos",
           ["Contrato", "Status", "Criticidade", "Setores Cliente", "Setores Fornecedor", "Dono",
            "Situação", "Versão", "Cód. Documento", "Objetivo"],
           [[
               c.name,
               get_contract_status([{ "target": s.target, "monthly_results": [
                   {"year": r.year, "month": r.month, "compliance_pct": r.compliance_pct} for r in s.monthly_results]} for s in c.slas]),
               c.criticality,
               ", ".join(c.client_sectors or ([c.client] if c.client else [])),
               ", ".join(c.supplier_sectors or ([c.supplier] if c.supplier else [])),
               c.owner.full_name if c.owner else "—",
               c.lifecycle_status, c.version, c.document_code or "", c.objective or "",
           ] for c in contracts])

    # SLAs
    _sheet(wb, "SLAs",
           ["Contrato", "SLA", "Tipo", "Meta", "Unidade", "Status"],
           [[
               c.name, s.name, s.type, s.target, s.unit,
               get_sla_status([{ "year": r.year, "month": r.month, "compliance_pct": r.compliance_pct} for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))], s.target),
           ] for c in contracts for s in c.slas])

    # Resultados mensais
    _sheet(wb, "Resultados Mensais",
           ["Contrato", "SLA", "Ano", "Mês", "Total", "Dentro da Meta", "Cumprimento (%)"],
           [[
               c.name, s.name, r.year, r.month, r.total, r.within_target, r.compliance_pct,
           ] for c in contracts for s in c.slas for r in sorted(s.monthly_results, key=lambda r: (r.year, r.month))])

    # Alertas
    _sheet(wb, "Alertas",
           ["Contrato", "SLA", "Critério", "Status", "Período", "Último (%)", "Meta", "Responsável", "Prazo", "Reenvios"],
           [[
               a.contract.name if a.contract else "", a.sla.name if a.sla else "", CRITERIA_LABEL.get(a.criteria, a.criteria),
               a.status, a.period, a.last_pct, a.target, a.manager.full_name if a.manager else "", _fmt(a.deadline), a.resend_count,
           ] for a in alerts])

    # Solicitações
    _sheet(wb, "Solicitações",
           ["Contrato", "Status", "Setor Solicitante", "Solicitante", "Outro Setor", "Outra Área", "Criticidade", "Fornecedor", "Solicitado em"],
           [[
               r.name, r.status, r.requester_sector, r.requested_by.full_name if r.requested_by else "",
               r.other_sector, r.other_area_user.full_name if r.other_area_user else "", r.criticality, r.supplier, _fmt(r.requested_at),
           ] for r in requests])

    # Usuários
    _sheet(wb, "Usuários",
           ["Nome", "E-mail", "Perfil", "Setor Principal", "Cargo", "Status", "Recebe Ciência"],
           [[
               u.full_name, u.email, u.access_profile, u.setor_principal, u.role_title, u.status, "Sim" if u.receives_ack else "Não",
           ] for u in users])

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"provida-contratos-{datetime.now().strftime('%Y-%m-%d')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
