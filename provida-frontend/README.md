# Provida Contratos — Frontend

Interface web (React + Vite) do Provida Contratos, **conectada ao backend
FastAPI real** (`provida-backend`). O login usa JWT, os dados vêm dos endpoints
e cada ação do usuário é uma chamada HTTP — não há mais dados mockados nem
`window.storage`.

## Rodando
```bash
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:8000 (padrão)
npm run dev               # http://localhost:5173
```
Suba o backend antes (veja `../provida-backend`). A porta 5173 já está liberada
no CORS do backend.

Login de teste: `camila.duarte@provida.com.br` / `provida123` (e os demais
listados no README da raiz). A tela de login também traz botões de acesso rápido
às contas de demonstração.

## Como está organizado

O antigo `App.jsx` de ~2100 linhas foi quebrado em módulos:

```
src/
  main.jsx              # monta o React
  App.jsx               # raiz: sessão (JWT), carga de dados, roteamento de telas e ações
  api/
    client.js           # cliente HTTP: token no localStorage, endpoints e
                        # mapeamento snake_case (backend) -> camelCase (front)
  lib/
    tokens.js           # design tokens (T), logo, fontes
    format.js           # helpers de formatação (datas, iniciais, etc.)
    constants.js        # rótulos e estados de domínio
    analytics.js        # análises de APRESENTAÇÃO (tendência, série, ordenação)
                        # — usa o status já calculado no backend, sem regra de negócio
  components/
    primitives.jsx      # StatusBadge, Card, Modal, botões, inputs, gráfico...
    Sidebar.jsx
    tables.jsx          # tabelas de contratos/solicitações + cartões de pendência
    email.jsx           # pré-visualização do e-mail de alerta
  pages/
    LoginScreen, Dashboard, MyContractsPage, ContractsPage,
    ContractDetail, ContractRequestDetail, AlertDetail, UsersPage
```

### Onde mora a regra de negócio

**No backend.** O status de contrato/SLA, a geração de alertas e o inbox de
pendências vêm calculados da API (`business_logic.py`). O front não recalcula
nada disso — apenas consome `contract.status`, `sla.status` e `GET /pendencias`.
As funções que ficam em `lib/analytics.js` são só apresentação (sparkline,
tendência mês-a-mês, ordenação), derivadas dos dados já classificados.

### O de/para de campos

O backend fala snake_case (`lifecycle_status`, `monthly_results`,
`compliance_pct`) e o front trabalha em camelCase. Toda a tradução acontece num
único lugar — os mappers em `src/api/client.js` — deixando os componentes limpos.

## Referência visual

`preview-standalone.html` é a versão autocontida original (sem build), mantida
só como referência visual. O que vale para evoluir o projeto é o `src/`.
