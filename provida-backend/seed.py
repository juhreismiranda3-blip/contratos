"""
Seed de desenvolvimento — popula o banco com os mesmos dados do protótipo
React (usuários Camila/Rafael/Diego/..., contratos, SLAs, resultados
mensais, solicitações). Senha de todos: provida123.

Rode com o venv ativo, a partir da pasta provida-backend:

    python seed.py

É idempotente: se o usuário Camila já existir, assume que o banco já foi
semeado e não faz nada (use --force pra recriar tudo do zero).
"""
import sys
from datetime import date, datetime, timedelta

from app.database import Base, engine, SessionLocal
from app.models import (
    User, Contract, ContractParticipant, ContractAcknowledgment, SLA,
    MonthlyResult, NonConformity, ContractHistoryEntry, ContractAlert, ContractRequest,
)
from app.security import hash_password


# ---------------------------------------------------------------------------
# Usuários — mesmos do protótipo (SEED_USERS do App.jsx)
# ---------------------------------------------------------------------------
USERS = [
    dict(id="u1", full_name="Camila Duarte", email="camila.duarte@provida.com.br", area="Gestão da Qualidade",
         role_title="Analista de Qualidade", status="Ativo", access_profile="Gestão da Qualidade",
         setor_principal="Gestão da Qualidade", science_sectors=["Farmácia", "Nutrição"], receives_ack=True),
    dict(id="u2", full_name="Rafael Nogueira", email="rafael.nogueira@provida.com.br", area="Manutenção",
         role_title="Coordenador de Manutenção", status="Ativo", access_profile="Usuário comum",
         setor_principal="Manutenção", science_sectors=["Manutenção", "Faturamento"], receives_ack=True),
    dict(id="u3", full_name="Beatriz Lopes", email="beatriz.lopes@provida.com.br", area="Higienização",
         role_title="Supervisora de Higienização", status="Ativo", access_profile="Usuário comum",
         setor_principal="Higienização", science_sectors=["Higienização"], receives_ack=True),
    dict(id="u4", full_name="Diego Farias", email="diego.farias@provida.com.br", area="TI",
         role_title="Coordenador de TI", status="Ativo", access_profile="Usuário comum",
         setor_principal="TI", science_sectors=["TI"], receives_ack=True),
    dict(id="u5", full_name="Fernanda Reis", email="fernanda.reis@provida.com.br", area="Farmácia",
         role_title="Farmacêutica Responsável", status="Ativo", access_profile="Usuário comum",
         setor_principal="Farmácia", science_sectors=[], receives_ack=False),
    dict(id="u6", full_name="Lucas Tavares", email="lucas.tavares@provida.com.br", area="Faturamento",
         role_title="Assistente Administrativo", status="Inativo", access_profile="Usuário comum",
         setor_principal="Faturamento", science_sectors=[], receives_ack=False),
]

DEFAULT_PASSWORD = "provida123"


def build_results(year, start_month, values):
    """Gera resultados mensais a partir de uma lista de percentuais (mesma helper do front)."""
    out = []
    for i, v in enumerate(values):
        out.append(dict(year=year, month=start_month + i, total=40,
                        within_target=round(40 * v / 100), compliance_pct=v))
    return out


# ---------------------------------------------------------------------------
# Contratos — mesmos do protótipo (SEED_CONTRACTS), já publicados (Vigente)
# ---------------------------------------------------------------------------
CONTRACTS = [
    dict(id="c1", name="Suprimento de Medicamentos Essenciais", client="Farmácia Central",
         supplier="MedSupply Distribuidora Ltda", criticality="Alta",
         objective="Garantir a reposição de medicamentos essenciais dentro do prazo pactuado, evitando ruptura de estoque em setores clínicos.",
         owner_id="u1", involved_sectors=["Farmácia", "Almoxarifado"], version="2.1",
         slas=[dict(id="s1", name="Prazo de Entrega de Pedidos", type="Tempo", target=90, unit="% dentro de 24h",
                    results=build_results(2026, 3, [92, 88, 84, 79, 76, 71]))],
         non_conformities=[
             dict(date=date(2026, 8, 10), description="Atraso de 3 dias na entrega de antibióticos para o CTI.", severity="Alta"),
             dict(date=date(2026, 7, 22), description="Divergência entre quantidade pedida e entregue de soro fisiológico.", severity="Média"),
         ],
         participants=[("Cliente", "u1"), ("Qualidade", "u1")], acknowledgments=[]),
    dict(id="c2", name="Manutenção Predial e Instalações", client="Setor de Manutenção",
         supplier="Predial Engenharia e Serviços", criticality="Média",
         objective="Assegurar tempo de resposta adequado a chamados de manutenção corretiva em áreas assistenciais.",
         owner_id="u2", involved_sectors=["Manutenção", "Engenharia Clínica"], version="1.4",
         slas=[dict(id="s2", name="Tempo de Resposta a Chamados", type="Tempo", target=90, unit="% dentro de 4h",
                    results=build_results(2026, 3, [94, 91, 89, 90, 87, 85]))],
         non_conformities=[dict(date=date(2026, 8, 5), description="Chamado de reparo elétrico atendido fora do prazo na Ala B.", severity="Média")],
         participants=[("Cliente", "u2"), ("Qualidade", "u1")],
         acknowledgments=[("Cliente", "u2")]),
    dict(id="c3", name="Higienização Hospitalar", client="Setor de Higienização",
         supplier="CleanHosp Serviços Ltda", criticality="Baixa",
         objective="Manter os padrões de limpeza terminal e concorrente conforme protocolo de controle de infecção.",
         owner_id="u3", involved_sectors=["Higienização", "CCIH"], version="1.0",
         slas=[dict(id="s3", name="Conformidade de Limpeza Terminal", type="Percentual", target=90, unit="% de conformidade",
                    results=build_results(2026, 3, [96, 97, 95, 98, 96, 97]))],
         non_conformities=[],
         participants=[("Cliente", "u3"), ("Qualidade", "u1")],
         acknowledgments=[("Cliente", "u3"), ("Qualidade", "u1")]),
    dict(id="c4", name="Nutrição Enteral e Parenteral", client="Serviço de Nutrição",
         supplier="NutriVida Produtos Hospitalares", criticality="Alta",
         objective="Fornecer fórmulas nutricionais com rastreabilidade e prazo compatível com a prescrição médica.",
         owner_id="u1", involved_sectors=["Nutrição", "Farmácia"], version="1.2",
         slas=[dict(id="s4", name="Entrega Conforme Prescrição", type="Percentual", target=90, unit="% de conformidade",
                    results=build_results(2026, 3, [93, 95, 94, 96, 95, 97]))],
         non_conformities=[dict(date=date(2026, 5, 14), description="Rótulo de fórmula enteral com informação divergente.", severity="Baixa")],
         participants=[("Cliente", "u1"), ("Qualidade", "u1")], acknowledgments=[]),
    dict(id="c5", name="Suporte Técnico de TI", client="Departamento de TI",
         supplier="InfraTech Soluções", criticality="Média",
         objective="Garantir disponibilidade e suporte às estações clínicas e sistemas críticos do hospital.",
         owner_id="u4", involved_sectors=["TI"], version="3.0",
         slas=[dict(id="s5", name="Resolução de Chamados Críticos", type="Tempo", target=90, unit="% dentro de 2h",
                    results=build_results(2026, 3, [88, 82, 78, 74, 81, 77]))],
         non_conformities=[
             dict(date=date(2026, 8, 18), description="Sistema de prescrição eletrônica indisponível por 45 minutos.", severity="Alta"),
             dict(date=date(2026, 6, 2), description="Chamado de rede não resolvido dentro do SLA na UTI Neonatal.", severity="Alta"),
         ],
         participants=[("Cliente", "u4"), ("Qualidade", "u1")],
         acknowledgments=[("Qualidade", "u1")]),
    dict(id="c6", name="Faturamento Terceirizado", client="Setor de Faturamento",
         supplier="Contafat Assessoria Ltda", criticality="Baixa",
         objective="Processar faturas de convênio dentro do prazo contratual, minimizando glosas por atraso.",
         owner_id="u2", involved_sectors=["Faturamento"], version="1.1",
         slas=[dict(id="s6", name="Processamento de Faturas", type="Tempo", target=90, unit="% dentro do prazo",
                    results=build_results(2026, 3, [91, 89, 86, 88, 85, 84]))],
         non_conformities=[dict(date=date(2026, 7, 30), description="Lote de faturas de convênio enviado com 2 dias de atraso.", severity="Baixa")],
         participants=[("Cliente", "u2"), ("Qualidade", "u1")],
         acknowledgments=[("Cliente", "u2"), ("Qualidade", "u1")]),
]

# Solicitações de contrato intersetorial (SEED_REQUESTS) — cobrem os estados do fluxo.
REQUESTS = [
    dict(name="Fornecimento de Gases Medicinais",
         objective="Garantir suprimento contínuo de oxigênio e ar comprimido medicinal para as unidades críticas.",
         criticality="Alta", supplier="OxiVida Gases Industriais",
         requester_sector="Manutenção", requested_by_id="u2",
         other_sector="TI", other_area_user_id="u4",
         status="Aguardando concordância",
         other_sector_approval={"approved": None, "byId": None, "at": None, "comment": ""},
         quality_approval={"approved": None, "byId": None, "at": None, "comment": ""}),
    dict(name="Serviço de Lavanderia Hospitalar",
         objective="Processar roupas e enxovais hospitalares com padrão de biossegurança adequado.",
         criticality="Média", supplier="LimpoTex Lavanderia Industrial",
         requester_sector="Higienização", requested_by_id="u3",
         other_sector="Faturamento", other_area_user_id="u2",
         status="Aguardando aprovação da Qualidade",
         other_sector_approval={"approved": True, "byId": "u2", "at": "2026-08-17T00:00:00", "comment": "De acordo — o custo cabe no orçamento do setor."},
         quality_approval={"approved": None, "byId": None, "at": None, "comment": ""}),
]


def already_seeded(db) -> bool:
    return db.query(User).filter(User.email == "camila.duarte@provida.com.br").first() is not None


def seed(force: bool = False):
    if force:
        print("--force: recriando todas as tabelas do zero…")
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if already_seeded(db) and not force:
            print("Banco já semeado (Camila existe). Use `python seed.py --force` para recriar.")
            return

        pw = hash_password(DEFAULT_PASSWORD)
        for u in USERS:
            db.add(User(password_hash=pw, **u))
        db.flush()

        for c in CONTRACTS:
            slas = c.pop("slas")
            ncs = c.pop("non_conformities")
            participants = c.pop("participants")
            acks = c.pop("acknowledgments")
            # Deriva os setores cliente/fornecedor a partir de involved_sectors (primeiro = cliente, resto = fornecedor).
            involved = c.get("involved_sectors", [])
            c.setdefault("client_sectors", involved[:1])
            c.setdefault("supplier_sectors", involved[1:])
            contract = Contract(lifecycle_status="Vigente", **c)
            db.add(contract)
            db.flush()

            for s in slas:
                results = s.pop("results")
                sla = SLA(contract_id=contract.id, **s)
                db.add(sla)
                db.flush()
                for r in results:
                    db.add(MonthlyResult(sla_id=sla.id, **r))

            for nc in ncs:
                db.add(NonConformity(contract_id=contract.id, **nc))
            for profile, uid in participants:
                db.add(ContractParticipant(contract_id=contract.id, profile=profile, user_id=uid))
            for profile, uid in acks:
                db.add(ContractAcknowledgment(contract_id=contract.id, profile=profile, user_id=uid,
                                              acknowledged_at=datetime(2026, 8, 1)))
            db.add(ContractHistoryEntry(contract_id=contract.id, type="Início de vigência",
                                        description="Contrato entrou em vigência.", user_name="Sistema"))

        for r in REQUESTS:
            db.add(ContractRequest(**r))

        db.commit()
        print(f"Seed concluído: {len(USERS)} usuários, {len(CONTRACTS)} contratos, {len(REQUESTS)} solicitações.")
        print(f"Login de teste: camila.duarte@provida.com.br / {DEFAULT_PASSWORD} (Gestão da Qualidade)")
    finally:
        db.close()


if __name__ == "__main__":
    seed(force="--force" in sys.argv)
