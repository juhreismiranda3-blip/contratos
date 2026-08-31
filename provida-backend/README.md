# Provida Contratos — Backend (FastAPI)

Backend real pro protótipo React que já validamos em chat: mesmo modelo de
dados, mesmas regras de negócio (status de SLA, geração de alerta, inbox
unificado de pendências, fluxo de solicitação → concordância → aprovação →
preenchimento do documento), agora com banco de dados, autenticação e
**disparo de e-mail de verdade** via Resend.

## O que já está pronto
- `seed.py` — popula o banco com os usuários e contratos de exemplo (mesmos do protótipo; senha `provida123`). Rode `python seed.py` (ou `python seed.py --force` para recriar do zero).
- Endpoints devolvem o **payload pronto pro front**: `GET /contracts` já traz cada contrato com status calculado, SLAs, participantes, ciência e histórico; `GET /alerts` e `GET /contract-requests` trazem os nomes resolvidos; `GET /users/directory` dá a lista mínima de pessoas para os seletores (qualquer usuário autenticado). Assim o front não recalcula nenhuma regra.
- `app/models.py` — todas as tabelas (User, Contract, SLA, MonthlyResult, ContractAlert, ContractRequest, etc.)
- `app/business_logic.py` — as mesmas funções puras do front (`get_sla_status`, `sync_alerts`, `derive_pendencias`), já testadas
- `app/email_service.py` — os templates de e-mail (mesmo visual do "Ver e-mail" do protótipo), prontos pra disparar via Resend
- `app/scheduler.py` — job que roda periodicamente, gera alerta novo quando um SLA fica crítico, e dispara o e-mail sozinho
- `app/routers/` — auth, users, contracts, alerts, contract-requests, pendencias
- Já testado ponta a ponta localmente com SQLite: login → solicitar contrato → concordância → aprovação → preenchimento → gestor cadastra SLA → gestor registra resultado mensal. Tudo funcionando.

## O que falta pra ficar 100% real
1. Trocar SQLite (só usado pra teste local) por Postgres de verdade
2. Conseguir uma API key do Resend
3. Rodar em algum lugar que fique no ar (não só na sua máquina)

## Passo a passo pra continuar no Claude Code

**1. Abra este projeto no Claude Code** (`claude` no terminal, dentro desta pasta).

**2. Crie a conta e o banco no Supabase** (grátis): https://supabase.com → New Project.
Depois em *Project Settings → Database*, copie a "Connection string" (URI).

**3. Crie a conta no Resend** (grátis): https://resend.com → API Keys → Create API Key.

**4. Configure o `.env`:**
```bash
cp .env.example .env
```
Edite o `.env` e preencha:
- `DATABASE_URL` com a connection string do Supabase
- `RESEND_API_KEY` com a chave do Resend
- `EMAIL_FROM` — em conta grátis do Resend, use `onboarding@resend.dev` até vocês verificarem o domínio `provida.com.br`

**5. Peça pro Claude Code:**
```
Instale as dependências deste projeto, rode as migrações (Base.metadata.create_all
já faz isso automaticamente na primeira subida), crie um script de seed com os
usuários de teste (mesmo do protótipo: Camila/Qualidade, Rafael/Manutenção,
Diego/TI, senha provida123 pra todos), suba o servidor com uvicorn, e teste o
fluxo de ponta a ponta: login, criar solicitação de contrato, e confirme que o
e-mail chegou de verdade na caixa de entrada configurada.
```

**6. Depois que estiver rodando local e o e-mail estiver chegando de verdade:**
peça pro Claude Code fazer o deploy (Render ou Railway são os mais simples pra
FastAPI + Postgres) e ajustar o `APP_BASE_URL` no `.env` de produção pra apontar
pro endereço final.

## Rodando localmente agora, pra testar
```bash
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # edite com suas chaves
uvicorn app.main:app --reload
```
Depois abra http://localhost:8000/docs — o Swagger já mostra todas as rotas testáveis direto no navegador.

## Estrutura
```
app/
  main.py            # entrypoint — junta os routers, sobe o scheduler
  config.py          # lê o .env
  database.py        # engine/session do SQLAlchemy
  models.py           # tabelas
  schemas.py          # validação de entrada/saída (Pydantic)
  security.py          # senha (bcrypt) + JWT
  business_logic.py    # regras puras, portadas do React
  email_service.py      # templates + envio via Resend
  scheduler.py           # job periódico de sincronização de alertas
  serializers.py          # ORM -> dict (pra alimentar business_logic.py)
  routers/
    auth.py, users.py, contracts.py, alerts.py, requests.py, pendencias.py
```
