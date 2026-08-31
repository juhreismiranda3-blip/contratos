"""
Modelos ORM — espelham exatamente as entidades já validadas no protótipo
(Contract, SLA, MonthlyResult, ContractAlert, ContractRequest, AppUser).
Campos que no protótipo eram arrays "soltos" de forma livre (responsáveis,
histórico de envio, resposta do alerta) viram colunas JSON aqui: são dados
que sempre são lidos/escritos inteiros, não precisam de tabela própria.
"""
import uuid
from datetime import datetime, date

from sqlalchemy import (
    Column, String, Boolean, Integer, Float, Date, DateTime, ForeignKey, JSON, Text
)
from sqlalchemy.orm import relationship

from app.database import Base


def gen_id(prefix: str):
    return lambda: f"{prefix}_{uuid.uuid4().hex[:12]}"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_id("u"))
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    area = Column(String, default="")
    role_title = Column(String, default="")
    status = Column(String, default="Ativo")  # Ativo | Inativo
    access_profile = Column(String, default="Usuário comum")  # Administrador | Gestão da Qualidade | Usuário comum
    setor_principal = Column(String, default="")
    science_sectors = Column(JSON, default=list)  # setores pelos quais é responsável pela ciência
    receives_ack = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Contract(Base):
    __tablename__ = "contracts"

    id = Column(String, primary_key=True, default=gen_id("c"))
    name = Column(String, nullable=False)
    client = Column(String, default="")
    supplier = Column(String, default="")
    criticality = Column(String, default="Média")  # Alta | Média | Baixa
    objective = Column(Text, default="")
    owner_id = Column(String, ForeignKey("users.id"), nullable=True)
    lifecycle_status = Column(String, default="Aguardando preenchimento")
    version = Column(String, default="1.0")
    involved_sectors = Column(JSON, default=list)

    # Um contrato intersetorial pode envolver vários setores de cada lado.
    # client/supplier (string) ficam como rótulo legível; as listas são a fonte de verdade.
    client_sectors = Column(JSON, default=list)     # setores cliente
    supplier_sectors = Column(JSON, default=list)   # setores fornecedor

    # Preenchidos pelo responsável após aprovação da Qualidade — ver ContractFillForm no front.
    process_name = Column(String, default="")
    keyword = Column(String, default="")
    meeting_date = Column(Date, nullable=True)
    part1_name = Column(String, default="")
    part1_location = Column(String, default="")
    part2_name = Column(String, default="")
    responsibles = Column(JSON, default=list)               # [{sector, personName, roleTitle}]
    party1_responsibilities = Column(JSON, default=list)     # [{description, managementTool}]
    party2_responsibilities = Column(JSON, default=list)
    revision_date = Column(Date, nullable=True)
    document_code = Column(String, default="")
    version_history = Column(JSON, default=list)             # [{version, description, date}]

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner = relationship("User", foreign_keys=[owner_id])
    slas = relationship("SLA", back_populates="contract", cascade="all, delete-orphan")
    participants = relationship("ContractParticipant", back_populates="contract", cascade="all, delete-orphan")
    acknowledgments = relationship("ContractAcknowledgment", back_populates="contract", cascade="all, delete-orphan")
    non_conformities = relationship("NonConformity", back_populates="contract", cascade="all, delete-orphan")
    history = relationship("ContractHistoryEntry", back_populates="contract", cascade="all, delete-orphan")


class ContractParticipant(Base):
    """Quem assina o contrato por qual parte — ex.: Cliente, Qualidade, Outra Área."""
    __tablename__ = "contract_participants"

    id = Column(Integer, primary_key=True, autoincrement=True)
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    profile = Column(String, nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)

    contract = relationship("Contract", back_populates="participants")
    user = relationship("User")


class ContractAcknowledgment(Base):
    __tablename__ = "contract_acknowledgments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    profile = Column(String, nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    acknowledged_at = Column(DateTime, default=datetime.utcnow)
    action = Column(String, default="Registrou ciência")

    contract = relationship("Contract", back_populates="acknowledgments")
    user = relationship("User")


class SLA(Base):
    __tablename__ = "slas"

    id = Column(String, primary_key=True, default=gen_id("s"))
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    name = Column(String, nullable=False)
    type = Column(String, default="Percentual")  # Percentual | Tempo
    target = Column(Float, default=90)
    unit = Column(String, default="")

    contract = relationship("Contract", back_populates="slas")
    monthly_results = relationship("MonthlyResult", back_populates="sla", cascade="all, delete-orphan", order_by="MonthlyResult.year, MonthlyResult.month")


class MonthlyResult(Base):
    __tablename__ = "monthly_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sla_id = Column(String, ForeignKey("slas.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    within_target = Column(Integer, nullable=False)
    compliance_pct = Column(Float, nullable=False)

    sla = relationship("SLA", back_populates="monthly_results")


class NonConformity(Base):
    __tablename__ = "non_conformities"

    id = Column(Integer, primary_key=True, autoincrement=True)
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    date = Column(Date, nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String, default="Média")

    contract = relationship("Contract", back_populates="non_conformities")


class ContractHistoryEntry(Base):
    __tablename__ = "contract_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    date = Column(DateTime, default=datetime.utcnow)
    type = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    user_name = Column(String, default="Sistema")  # texto livre — cobre também "Sistema" como autor

    contract = relationship("Contract", back_populates="history")


class ContractAlert(Base):
    __tablename__ = "contract_alerts"

    id = Column(String, primary_key=True, default=gen_id("al"))
    contract_id = Column(String, ForeignKey("contracts.id"), nullable=False)
    sla_id = Column(String, ForeignKey("slas.id"), nullable=False)
    criteria = Column(String, nullable=False)  # critico_mensal | recorrencia_3meses | ambos
    status = Column(String, default="Pendente")  # Pendente | Respondido
    target = Column(Float, nullable=False)
    unit = Column(String, default="")
    period = Column(String, nullable=False)  # ex.: "Ago/26"
    last_pct = Column(Float, nullable=False)
    manager_id = Column(String, ForeignKey("users.id"), nullable=False)

    emitted_at = Column(DateTime, default=datetime.utcnow)
    deadline = Column(DateTime, nullable=False)
    resend_count = Column(Integer, default=0)
    send_history = Column(JSON, default=list)  # [{date, note}]

    # Preenchido quando status = Respondido
    response = Column(JSON, nullable=True)  # {opinion, decision, action, actionDeadline, recipients[], observations, respondedById, respondedAt}

    contract = relationship("Contract")
    sla = relationship("SLA")
    manager = relationship("User")


class ContractRequest(Base):
    """Solicitação de novo contrato intersetorial: gestor pede → outra área concorda → Qualidade aprova."""
    __tablename__ = "contract_requests"

    id = Column(String, primary_key=True, default=gen_id("req"))
    name = Column(String, nullable=False)
    objective = Column(Text, default="")
    criticality = Column(String, default="Média")
    supplier = Column(String, default="")

    requester_sector = Column(String, nullable=False)
    requested_by_id = Column(String, ForeignKey("users.id"), nullable=False)
    other_sector = Column(String, nullable=False)
    other_area_user_id = Column(String, ForeignKey("users.id"), nullable=False)

    requested_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="Aguardando concordância")

    other_sector_approval = Column(JSON, default=lambda: {"approved": None, "byId": None, "at": None, "comment": ""})
    quality_approval = Column(JSON, default=lambda: {"approved": None, "byId": None, "at": None, "comment": ""})

    resulting_contract_id = Column(String, ForeignKey("contracts.id"), nullable=True)

    requested_by = relationship("User", foreign_keys=[requested_by_id])
    other_area_user = relationship("User", foreign_keys=[other_area_user_id])
