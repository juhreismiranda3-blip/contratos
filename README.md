# Provida Contratos

Sistema de gestão de contratos intersetoriais do Complexo Médico Provida:
acompanhamento de SLAs, alertas automáticos quando um indicador fica crítico,
inbox unificado de pendências e o fluxo completo de solicitação de um novo
contrato (solicitação → concordância da outra área → aprovação da Qualidade →
preenchimento do documento pelo responsável).

O repositório tem duas partes, que agora funcionam **conectadas de verdade**:

| Pasta | O que é | Stack |
|-------|---------|-------|
| [`provida-backend/`](./provida-backend) | API + banco + autenticação + disparo de e-mail + job de alertas | FastAPI, SQLAlchemy, JWT, APScheduler, Resend |
| [`provida-frontend/`](./provida-frontend) | Interface web (SPA) | React 18 + Vite |

## Arquitetura em uma frase

O backend é a **fonte única de verdade das regras de negócio**: ele calcula o
status de cada contrato e de cada SLA, gera os alertas e monta o inbox de
pendências. O frontend só apresenta — autentica via JWT, busca os dados prontos
nos endpoints e transforma cada ação do usuário numa chamada HTTP. Não há mais
lógica de negócio duplicada nos dois lados.

```
React (Vite)  ──►  fetch + JWT  ──►  FastAPI  ──►  SQLAlchemy  ──►  Postgres/SQLite
   camelCase   ◄── mapeamento ──   snake_case        (RLS em Python)
```

## Rodando localmente (ponta a ponta)

### 1. Backend (porta 8000)
```bash
cd provida-backend
python3 -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                 # SQLite/dev já funciona sem editar
python seed.py                                       # cria usuários e contratos de exemplo
uvicorn app.main:app --reload
```
Swagger em http://localhost:8000/docs.

### 2. Frontend (porta 5173)
```bash
cd provida-frontend
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:8000 (padrão)
npm run dev
```
Abra http://localhost:5173.

### Contas de teste (senha `provida123` para todas)
| E-mail | Perfil | Papel |
|--------|--------|-------|
| camila.duarte@provida.com.br | Gestão da Qualidade | vê tudo, aprova solicitações, gerencia usuários |
| rafael.nogueira@provida.com.br | Usuário comum (gestor) | Manutenção |
| diego.farias@provida.com.br | Usuário comum (gestor) | TI |
| beatriz.lopes@provida.com.br | Usuário comum (gestor) | Higienização |

> A porta do frontend (5173) precisa estar na lista de CORS do backend
> (`app/main.py`) — o padrão já inclui `localhost:5173` e `localhost:3000`.

## Contrato de API (resumo)

| Método | Rota | Uso |
|--------|------|-----|
| `POST` | `/auth/login` | login, devolve JWT + usuário |
| `GET`  | `/contracts?published_only=` | contratos visíveis (payload completo, com status calculado) |
| `GET`  | `/contracts/{id}` | detalhe do contrato |
| `POST` | `/contracts` · `/contracts/{id}/fill` | cadastro direto / preenchimento pós-aprovação |
| `POST` | `/contracts/{id}/slas` · `/contracts/slas/{id}/results` | SLA e resultado mensal |
| `POST` | `/contracts/{id}/non-conformities` · `/acknowledge` | NC / ciência |
| `GET`/`POST` | `/alerts`, `/alerts/{id}/respond`, `/alerts/{id}/resend` | alertas de SLA |
| `GET`/`POST` | `/contract-requests`, `/{id}/decide?decision=` | solicitação intersetorial |
| `GET`  | `/pendencias` | inbox unificado (já calculado no backend) |
| `GET`  | `/users/directory` | lista mínima de pessoas p/ seletores (qualquer autenticado) |
| `GET`/`POST`/`PATCH` | `/users`, `/users/{id}`, `/users/{id}/reset-password` | usuários (só Qualidade/Admin) |

## O que falta para produção

1. **Postgres** no lugar do SQLite — basta apontar `DATABASE_URL` no `.env` do
   backend para a connection string do Supabase (ou outro Postgres).
2. **Resend** — preencher `RESEND_API_KEY` e `EMAIL_FROM` para os e-mails saírem
   de verdade (sem a chave, o backend só loga e não envia — modo dev).
3. **Deploy** — Render ou Railway são os mais simples para FastAPI + Postgres.
   Depois, ajustar `APP_BASE_URL` (backend) e `VITE_API_URL` (frontend) para os
   endereços finais e incluir o domínio do front no CORS.

Detalhes de cada passo nos READMEs de [`provida-backend`](./provida-backend/README.md)
e [`provida-frontend`](./provida-frontend/README.md).
