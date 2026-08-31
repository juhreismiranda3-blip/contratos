from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, ConfigDict


# ---------- Auth ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ---------- User ----------
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    area: str
    role_title: str
    status: str
    access_profile: str
    setor_principal: str
    science_sectors: list[str]
    receives_ack: bool


class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    area: str = ""
    role_title: str = ""
    access_profile: str = "Usuário comum"
    setor_principal: str = ""
    science_sectors: list[str] = []
    receives_ack: bool = False


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role_title: Optional[str] = None
    setor_principal: Optional[str] = None
    access_profile: Optional[str] = None
    science_sectors: Optional[list[str]] = None
    receives_ack: Optional[bool] = None
    status: Optional[str] = None


class PasswordReset(BaseModel):
    new_password: str


# ---------- SLA / Monthly result ----------
class MonthlyResultCreate(BaseModel):
    year: int
    month: int
    total: int
    within_target: int


class SLACreate(BaseModel):
    name: str
    type: str = "Percentual"
    target: float = 90
    unit: str = ""


class SLAOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: str
    target: float
    unit: str


# ---------- Contract ----------
class ContractCreate(BaseModel):
    """Elaboração direta de contrato intersetorial (atalho da Qualidade/Administrador).
    Um contrato pode ter vários setores cliente e vários setores fornecedor. A Qualidade
    entra automaticamente pelo perfil de quem cadastra — não é um campo do formulário."""
    name: str
    criticality: str = "Média"
    objective: str = ""
    owner_id: str
    status: str = "Rascunho"
    client_sectors: list[str] = []
    supplier_sectors: list[str] = []
    science_client_ids: list[str] = []      # responsáveis pela ciência — lado cliente
    science_supplier_ids: list[str] = []    # responsáveis pela ciência — lado fornecedor


class ContractOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client: str
    supplier: str
    criticality: str
    objective: str
    owner_id: Optional[str]
    lifecycle_status: str
    version: str
    involved_sectors: list[str]
    client_sectors: list[str] = []
    supplier_sectors: list[str] = []
    document_code: str


class MonthlyResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    year: int
    month: int
    total: int
    within_target: int
    compliance_pct: float


class SLADetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: str
    target: float
    unit: str
    status: str  # calculado via get_sla_status — Bom | Atenção | Crítico
    monthly_results: list[MonthlyResultOut]


class ParticipantOut(BaseModel):
    profile: str
    user_id: str
    user_name: str


class AcknowledgmentOut(BaseModel):
    profile: str
    user_id: str
    user_name: str
    acknowledged_at: datetime
    action: str


class NonConformityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    date: date
    description: str
    severity: str


class HistoryEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: datetime
    type: str
    description: str
    user_name: str


class ContractDetailOut(ContractOut):
    """Versão completa usada na tela de detalhe — inclui tudo que hoje é carregado junto no protótipo (SLAs com resultados, participantes, ciência, NC, histórico)."""
    status: str  # Bom | Atenção | Crítico — calculado a partir dos SLAs
    process_name: str
    keyword: str
    meeting_date: Optional[date]
    part1_name: str
    part1_location: str
    part2_name: str
    responsibles: list[dict]
    party1_responsibilities: list[dict]
    party2_responsibilities: list[dict]
    revision_date: Optional[date]
    version_history: list[dict]
    slas: list[SLADetailOut]
    participants: list[ParticipantOut]
    acknowledgments: list[AcknowledgmentOut]
    non_conformities: list[NonConformityOut]
    history: list[HistoryEntryOut]


class ContractFillIn(BaseModel):
    """Formulário preenchido pelo responsável depois da aprovação — mesmos campos do documento real."""
    process_name: str
    keyword: str = ""
    meeting_date: Optional[date] = None
    part1_name: str
    part1_location: str = ""
    part2_name: str
    objective: str = ""
    responsibles: list[dict]                    # [{sector, personName, roleTitle}]
    party1_responsibilities: list[dict] = []      # [{description, managementTool}]
    party2_responsibilities: list[dict] = []
    revision_date: date
    document_code: Optional[str] = None


class NonConformityCreate(BaseModel):
    date: date
    description: str
    severity: str = "Média"


# ---------- Alert ----------
class AlertResponseIn(BaseModel):
    opinion: str
    decision: str
    action: str = ""
    action_deadline: Optional[date] = None
    observations: str = ""
    recipient_ids: list[str]


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    contract_id: str
    sla_id: str
    criteria: str
    status: str
    target: float
    unit: str
    period: str
    last_pct: float
    manager_id: str
    deadline: datetime
    resend_count: int


# ---------- Contract request (solicitação intersetorial) ----------
class ContractRequestCreate(BaseModel):
    name: str
    objective: str = ""
    criticality: str = "Média"
    supplier: str = ""
    other_area_user_id: str


class ContractRequestDecision(BaseModel):
    comment: str = ""


class ContractRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: str
    requester_sector: str
    requested_by_id: str
    other_sector: str
    other_area_user_id: str
    requested_at: datetime
