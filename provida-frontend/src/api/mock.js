/*
  API MOCK — usada só na build OFFLINE (VITE_OFFLINE=true).
  Reproduz a interface de api/client.js com dados de exemplo em memória, para
  o app rodar sem backend (arquivo único, abrível com duplo-clique). Aqui — e
  SÓ aqui — voltam as funções de regra de negócio, porque não há backend para
  calculá-las. No app real, quem calcula é o FastAPI.
*/

/* ---------------- regras (offline only) ---------------- */
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const fmtMonth = (y, m) => `${MESES[m - 1]}/${String(y).slice(2)}`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const CRITERIA_LABEL = { ambos: "Crítico mensal + recorrência", critico_mensal: "Resultado crítico no mês", recorrencia_3meses: "Recorrência (3 meses)" };

function slaStatus(mr, target) {
  if (!mr.length) return "Bom";
  const last = mr[mr.length - 1].compliancePct;
  const last3 = mr.slice(-3);
  const rec = last3.length === 3 && last3.every((m) => m.compliancePct < target);
  if (last < 80 || rec) return "Crítico";
  if (last >= 80 && last <= 90) return "Atenção";
  return "Bom";
}
function contractStatus(c) {
  const st = c.slas.map((s) => slaStatus(s.monthlyResults, s.target));
  if (st.includes("Crítico")) return "Crítico";
  if (st.includes("Atenção")) return "Atenção";
  return "Bom";
}
function alertCondition(mr, target) {
  if (!mr.length) return null;
  const last = mr[mr.length - 1], last3 = mr.slice(-3);
  const crit = last.compliancePct < 80;
  const rec = last3.length === 3 && last3.every((m) => m.compliancePct < target);
  if (!crit && !rec) return null;
  return { criteria: crit && rec ? "ambos" : crit ? "critico_mensal" : "recorrencia_3meses", period: fmtMonth(last.year, last.month), lastPct: last.compliancePct };
}
const isManager = (u) => u.accessProfile === "Usuário comum";

/* ---------------- seed ---------------- */
const uid = (p) => `${p}_${Math.random().toString(16).slice(2, 10)}`;
const results = (y, sm, vals) => vals.map((v, i) => ({ year: y, month: sm + i, total: 40, withinTarget: Math.round(40 * v / 100), compliancePct: v }));

const USERS = [
  { id: "u1", fullName: "Camila Duarte", email: "camila.duarte@provida.com.br", area: "Gestão da Qualidade", roleTitle: "Analista de Qualidade", status: "Ativo", accessProfile: "Gestão da Qualidade", setorPrincipal: "Gestão da Qualidade", scienceSectors: ["Farmácia", "Nutrição"], receivesAck: true },
  { id: "u2", fullName: "Rafael Nogueira", email: "rafael.nogueira@provida.com.br", area: "Manutenção", roleTitle: "Coordenador de Manutenção", status: "Ativo", accessProfile: "Usuário comum", setorPrincipal: "Manutenção", scienceSectors: ["Manutenção", "Faturamento"], receivesAck: true },
  { id: "u3", fullName: "Beatriz Lopes", email: "beatriz.lopes@provida.com.br", area: "Higienização", roleTitle: "Supervisora de Higienização", status: "Ativo", accessProfile: "Usuário comum", setorPrincipal: "Higienização", scienceSectors: ["Higienização"], receivesAck: true },
  { id: "u4", fullName: "Diego Farias", email: "diego.farias@provida.com.br", area: "TI", roleTitle: "Coordenador de TI", status: "Ativo", accessProfile: "Usuário comum", setorPrincipal: "TI", scienceSectors: ["TI"], receivesAck: true },
  { id: "u5", fullName: "Fernanda Reis", email: "fernanda.reis@provida.com.br", area: "Farmácia", roleTitle: "Farmacêutica Responsável", status: "Ativo", accessProfile: "Usuário comum", setorPrincipal: "Farmácia", scienceSectors: [], receivesAck: false },
  { id: "u6", fullName: "Lucas Tavares", email: "lucas.tavares@provida.com.br", area: "Faturamento", roleTitle: "Assistente Administrativo", status: "Inativo", accessProfile: "Usuário comum", setorPrincipal: "Faturamento", scienceSectors: [], receivesAck: false },
];
const nameOf = (id) => USERS.find((u) => u.id === id)?.fullName || "—";

function mkContract(o) {
  const clientSectors = o.clientSectors || (o.involvedSectors || []).slice(0, 1);
  const supplierSectors = o.supplierSectors || (o.involvedSectors || []).slice(1);
  return {
    id: o.id, name: o.name, client: clientSectors.join(", "), supplier: supplierSectors.join(", "),
    criticality: o.criticality, objective: o.objective, owner: nameOf(o.ownerId), ownerId: o.ownerId,
    lifecycleStatus: o.lifecycleStatus || "Vigente", version: o.version || "1.0",
    involvedSectors: o.involvedSectors || [], documentCode: o.documentCode || "",
    clientSectors, supplierSectors,
    processName: o.processName || "", keyword: "", meetingDate: "", part1Name: o.part1Name || "", part1Location: "", part2Name: o.part2Name || "",
    responsibles: o.responsibles || [], party1Responsibilities: [], party2Responsibilities: [], revisionDate: o.revisionDate || "", versionHistory: o.versionHistory || [],
    slas: o.slas || [], participants: o.participants || [], acknowledgments: o.acknowledgments || [],
    nonConformities: o.nonConformities || [], history: o.history || [{ date: "2026-03-01T00:00:00", type: "Início de vigência", description: "Contrato entrou em vigência.", user: "Sistema" }],
  };
}

let CONTRACTS = [
  mkContract({ id: "c1", name: "Suprimento de Medicamentos Essenciais", involvedSectors: ["Farmácia", "Almoxarifado"], criticality: "Alta", objective: "Garantir a reposição de medicamentos essenciais dentro do prazo pactuado.", ownerId: "u1", version: "2.1",
    slas: [{ id: "s1", name: "Prazo de Entrega de Pedidos", type: "Tempo", target: 90, unit: "% dentro de 24h", monthlyResults: results(2026, 3, [92, 88, 84, 79, 76, 71]) }],
    nonConformities: [{ date: "2026-08-10", description: "Atraso de 3 dias na entrega de antibióticos para o CTI.", severity: "Alta" }],
    participants: [{ profile: "Cliente", name: "Camila Duarte", userId: "u1" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }] }),
  mkContract({ id: "c2", name: "Manutenção Predial e Instalações", involvedSectors: ["Manutenção", "Engenharia Clínica"], criticality: "Média", objective: "Assegurar tempo de resposta a chamados de manutenção corretiva.", ownerId: "u2", version: "1.4",
    slas: [{ id: "s2", name: "Tempo de Resposta a Chamados", type: "Tempo", target: 90, unit: "% dentro de 4h", monthlyResults: results(2026, 3, [94, 91, 89, 90, 87, 85]) }],
    participants: [{ profile: "Cliente", name: "Rafael Nogueira", userId: "u2" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }],
    acknowledgments: [{ profile: "Cliente", userName: "Rafael Nogueira", acknowledgedAt: "2026-08-06", action: "Registrou ciência" }] }),
  mkContract({ id: "c3", name: "Higienização Hospitalar", involvedSectors: ["Higienização", "CCIH"], criticality: "Baixa", objective: "Manter padrões de limpeza terminal conforme protocolo de controle de infecção.", ownerId: "u3", version: "1.0",
    slas: [{ id: "s3", name: "Conformidade de Limpeza Terminal", type: "Percentual", target: 90, unit: "% de conformidade", monthlyResults: results(2026, 3, [96, 97, 95, 98, 96, 97]) }],
    participants: [{ profile: "Cliente", name: "Beatriz Lopes", userId: "u3" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }],
    acknowledgments: [{ profile: "Cliente", userName: "Beatriz Lopes", acknowledgedAt: "2026-03-02", action: "Registrou ciência" }, { profile: "Qualidade", userName: "Camila Duarte", acknowledgedAt: "2026-03-03", action: "Registrou ciência" }] }),
  mkContract({ id: "c4", name: "Nutrição Enteral e Parenteral", involvedSectors: ["Nutrição", "Farmácia"], criticality: "Alta", objective: "Fornecer fórmulas nutricionais com rastreabilidade e prazo compatível com a prescrição.", ownerId: "u1", version: "1.2",
    slas: [{ id: "s4", name: "Entrega Conforme Prescrição", type: "Percentual", target: 90, unit: "% de conformidade", monthlyResults: results(2026, 3, [93, 95, 94, 96, 95, 97]) }],
    participants: [{ profile: "Cliente", name: "Camila Duarte", userId: "u1" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }] }),
  mkContract({ id: "c5", name: "Suporte Técnico de TI", involvedSectors: ["TI"], criticality: "Média", objective: "Garantir disponibilidade e suporte às estações clínicas e sistemas críticos.", ownerId: "u4", version: "3.0",
    slas: [{ id: "s5", name: "Resolução de Chamados Críticos", type: "Tempo", target: 90, unit: "% dentro de 2h", monthlyResults: results(2026, 3, [88, 82, 78, 74, 81, 77]) }],
    nonConformities: [{ date: "2026-08-18", description: "Sistema de prescrição eletrônica indisponível por 45 minutos.", severity: "Alta" }],
    participants: [{ profile: "Cliente", name: "Diego Farias", userId: "u4" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }],
    acknowledgments: [{ profile: "Qualidade", userName: "Camila Duarte", acknowledgedAt: "2026-08-02", action: "Registrou ciência" }] }),
  mkContract({ id: "c6", name: "Faturamento Terceirizado", involvedSectors: ["Faturamento"], criticality: "Baixa", objective: "Processar faturas de convênio dentro do prazo contratual.", ownerId: "u2", version: "1.1",
    slas: [{ id: "s6", name: "Processamento de Faturas", type: "Tempo", target: 90, unit: "% dentro do prazo", monthlyResults: results(2026, 3, [91, 89, 86, 88, 85, 84]) }],
    participants: [{ profile: "Cliente", name: "Rafael Nogueira", userId: "u2" }, { profile: "Qualidade", name: "Camila Duarte", userId: "u1" }] }),
];

let REQUESTS = [
  { id: "req1", name: "Fornecimento de Gases Medicinais", objective: "Garantir suprimento contínuo de oxigênio e ar comprimido medicinal.", criticality: "Alta", supplier: "OxiVida Gases Industriais", status: "Aguardando concordância", requesterSector: "Manutenção", requestedById: "u2", requestedByName: "Rafael Nogueira", otherSector: "TI", otherAreaUserId: "u4", otherAreaUserName: "Diego Farias", requestedAt: "2026-08-19", otherSectorApproval: { approved: null, byName: null, at: null, comment: "" }, qualityApproval: { approved: null, byName: null, at: null, comment: "" }, resultingContractId: null },
  { id: "req2", name: "Serviço de Lavanderia Hospitalar", objective: "Processar roupas e enxovais hospitalares com padrão de biossegurança.", criticality: "Média", supplier: "LimpoTex Lavanderia Industrial", status: "Aguardando aprovação da Qualidade", requesterSector: "Higienização", requestedById: "u3", requestedByName: "Beatriz Lopes", otherSector: "Faturamento", otherAreaUserId: "u2", otherAreaUserName: "Rafael Nogueira", requestedAt: "2026-08-15", otherSectorApproval: { approved: true, byName: "Rafael Nogueira", at: "2026-08-17", comment: "De acordo — cabe no orçamento." }, qualityApproval: { approved: null, byName: null, at: null, comment: "" }, resultingContractId: null },
];

let ALERTS = [];
function syncAlerts() {
  CONTRACTS.filter((c) => c.lifecycleStatus === "Vigente").forEach((c) => c.slas.forEach((s) => {
    const cond = alertCondition(s.monthlyResults, s.target);
    if (!cond) return;
    if (ALERTS.some((a) => a.contractId === c.id && a.slaId === s.id && a.period === cond.period)) return;
    ALERTS.unshift({ id: uid("al"), contractId: c.id, slaId: s.id, contractName: c.name, slaName: s.name, criteria: cond.criteria, status: "Pendente", target: s.target, unit: s.unit, period: cond.period, lastPct: cond.lastPct, managerId: c.ownerId, managerName: c.owner, emittedAt: todayISO(), deadline: addDays(todayISO(), 3), resendCount: 0, sendHistory: [{ date: todayISO(), note: `E-mail enviado a ${c.owner}.` }], response: null });
  }));
}
function addDays(iso, d) { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); }
syncAlerts();

/* status calculado embutido (como o backend faria) */
const withStatus = (c) => ({ ...c, status: contractStatus(c), slas: c.slas.map((s) => ({ ...s, status: slaStatus(s.monthlyResults, s.target) })) });

function pendencias(user) {
  const today = new Date(todayISO());
  const scope = isManager(user) ? CONTRACTS.filter((c) => c.ownerId === user.id || c.participants.some((p) => p.userId === user.id) || c.involvedSectors.includes(user.setorPrincipal)) : CONTRACTS;
  const ids = new Set(scope.map((c) => c.id));
  const items = [];
  ALERTS.filter((a) => a.status === "Pendente" && ids.has(a.contractId)).forEach((a) => {
    const dd = Math.round((new Date(a.deadline) - today) / 86400000);
    items.push({ id: `alerta:${a.id}`, kind: "alerta", refId: a.id, contractId: a.contractId, contractName: a.contractName, badge: CRITERIA_LABEL[a.criteria], detail: `Cumprimento: ${a.lastPct}% · Meta: ${a.target}%`, ownerName: a.managerName, daysInfo: dd < 0 ? `Vencido há ${Math.abs(dd)} dia(s)` : dd === 0 ? "Vence hoje" : `Vence em ${dd} dia(s)`, overdue: dd < 0, priority: a.criteria === "ambos" ? 0 : a.criteria === "critico_mensal" ? 1 : 2, ctaLabel: "Responder alerta" });
  });
  scope.forEach((c) => {
    const mine = c.participants.some((p) => p.userId === user.id);
    const acked = c.acknowledgments.some((a) => a.userName === user.fullName);
    if (c.lifecycleStatus === "Aguardando preenchimento") return;
    if (mine && !acked) items.push({ id: `ciencia:${c.id}`, kind: "ciencia", contractId: c.id, contractName: c.name, badge: "Ciência", detail: contractStatus(c) !== "Bom" ? "Resultado mensal abaixo da meta" : "Nova versão do contrato disponível", ownerName: null, daysInfo: "Pendente há 0 dia(s)", overdue: false, priority: 3, ctaLabel: "Tomar ciência" });
  });
  scope.forEach((c) => { if (c.lifecycleStatus === "Aguardando preenchimento" && c.ownerId === user.id) items.push({ id: `preencher:${c.id}`, kind: "preencher", contractId: c.id, contractName: c.name, badge: "Preencher", detail: "Aprovado pela Qualidade — preencha o documento completo.", ownerName: null, daysInfo: "Aprovado há 0 dia(s)", overdue: false, priority: 0.5, ctaLabel: "Preencher contrato" }); });
  REQUESTS.forEach((r) => {
    if (r.status === "Aguardando concordância" && r.otherAreaUserId === user.id) items.push({ id: `concordancia:${r.id}`, kind: "concordancia", refId: r.id, contractId: null, contractName: r.name, badge: "Concordância", detail: `Solicitado por ${r.requestedByName} · fornecedor ${r.supplier}`, ownerName: null, daysInfo: "Solicitado há 0 dia(s)", overdue: false, priority: 1.5, ctaLabel: "Analisar solicitação" });
    if (r.status === "Aguardando aprovação da Qualidade" && !isManager(user)) items.push({ id: `aprovacao:${r.id}`, kind: "aprovacao", refId: r.id, contractId: null, contractName: r.name, badge: "Aprovação", detail: `${r.requesterSector} + ${r.otherSector} · concordância já registrada`, ownerName: null, daysInfo: "Aguardando há 0 dia(s)", overdue: false, priority: 1.5, ctaLabel: "Analisar solicitação" });
  });
  return items.sort((a, b) => a.priority - b.priority || Number(b.overdue) - Number(a.overdue));
}

/* ---------------- sessão + api ---------------- */
let CURRENT = null;
const clone = (x) => JSON.parse(JSON.stringify(x));
const delay = (v) => new Promise((res) => setTimeout(() => res(v), 120));

export function getToken() { try { return localStorage.getItem("provida-offline-user"); } catch { return null; } }
export function getStoredUser() { try { const id = localStorage.getItem("provida-offline-user"); const u = USERS.find((x) => x.id === id); if (u) CURRENT = u; return u ? clone(u) : null; } catch { return null; } }
export function clearSession() { CURRENT = null; try { localStorage.removeItem("provida-offline-user"); } catch {} }
export class ApiError extends Error { constructor(m, s) { super(m); this.status = s; } }

export const api = {
  async login(email, password) {
    const u = USERS.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password !== "provida123") throw new ApiError("E-mail ou senha inválidos.", 401);
    if (u.status !== "Ativo") throw new ApiError("Usuário inativo. Procure a Gestão da Qualidade.", 403);
    CURRENT = u; try { localStorage.setItem("provida-offline-user", u.id); } catch {}
    return clone(u);
  },
  listContracts: () => delay(CONTRACTS.map((c) => clone(withStatus(c)))),
  getContract: (id) => delay(clone(withStatus(CONTRACTS.find((c) => c.id === id)))),
  createContract: async (p) => {
    const owner = USERS.find((u) => u.id === p.owner_id);
    const clientSectors = p.client_sectors || [], supplierSectors = p.supplier_sectors || [];
    const parts = [];
    const push = (userId, profile) => { if (userId && !parts.some((x) => x.userId === userId && x.profile === profile) && USERS.find((u) => u.id === userId)) parts.push({ profile, name: nameOf(userId), userId }); };
    push(p.owner_id, "Cliente"); (p.science_client_ids || []).forEach((id) => push(id, "Cliente")); (p.science_supplier_ids || []).forEach((id) => push(id, "Fornecedor")); push(CURRENT.id, "Qualidade");
    const c = mkContract({ id: uid("c"), name: p.name, criticality: p.criticality, objective: p.objective, ownerId: p.owner_id, clientSectors, supplierSectors, involvedSectors: [...new Set([...clientSectors, ...supplierSectors])], lifecycleStatus: p.status || "Rascunho", participants: parts, history: [{ date: todayISO() + "T00:00:00", type: "Criação", description: "Contrato cadastrado no sistema.", user: CURRENT.fullName }] });
    CONTRACTS = [c, ...CONTRACTS];
    return delay({ id: c.id });
  },
  fillContract: async (id, p) => { const c = CONTRACTS.find((x) => x.id === id); if (c) { Object.assign(c, { processName: p.process_name, part1Name: p.part1_name, part2Name: p.part2_name, objective: p.objective || c.objective, responsibles: p.responsibles || [], party1Responsibilities: p.party1_responsibilities || [], party2Responsibilities: p.party2_responsibilities || [], revisionDate: p.revision_date, documentCode: p.document_code || "MP.DOC-01", lifecycleStatus: "Vigente" }); c.history.unshift({ date: todayISO() + "T00:00:00", type: "Publicação", description: "Documento preenchido e contrato publicado.", user: CURRENT.fullName }); } return delay({}); },
  acknowledge: async (id, profile) => { const c = CONTRACTS.find((x) => x.id === id); if (c) c.acknowledgments.push({ profile, userName: CURRENT.fullName, acknowledgedAt: todayISO(), action: "Registrou ciência" }); return delay({}); },
  addNonConformity: async (id, p) => { const c = CONTRACTS.find((x) => x.id === id); if (c) { c.nonConformities.unshift(p); c.history.unshift({ date: p.date + "T00:00:00", type: "Não conformidade", description: p.description, user: CURRENT.fullName }); } return delay({}); },
  addSla: async (id, p) => { const c = CONTRACTS.find((x) => x.id === id); if (c) c.slas.push({ id: uid("s"), name: p.name, type: p.type, target: p.target, unit: p.unit, monthlyResults: [] }); return delay({}); },
  addResult: async (slaId, p) => { CONTRACTS.forEach((c) => c.slas.forEach((s) => { if (s.id === slaId) s.monthlyResults.push({ year: p.year, month: p.month, total: p.total, withinTarget: p.within_target, compliancePct: p.total ? Math.round((p.within_target / p.total) * 100) : 0 }); })); syncAlerts(); return delay({}); },

  listAlerts: () => delay(ALERTS.map(clone)),
  respondAlert: async (id, p) => { const a = ALERTS.find((x) => x.id === id); if (a) { a.status = "Respondido"; a.response = { opinion: p.opinion, decision: p.decision, action: p.action, actionDeadline: p.action_deadline, observations: p.observations, recipientIds: p.recipient_ids, respondedById: CURRENT.id, respondedAt: todayISO() }; } return delay({}); },
  resendAlert: async (id) => { const a = ALERTS.find((x) => x.id === id); if (a) { a.resendCount += 1; a.sendHistory.push({ date: todayISO(), note: `Reenvio manual do alerta a ${a.managerName}.` }); } return delay({}); },

  listRequests: () => delay(REQUESTS.map(clone)),
  createRequest: async (p) => { const other = USERS.find((u) => u.id === p.other_area_user_id); const r = { id: uid("req"), name: p.name, objective: p.objective, criticality: p.criticality, supplier: p.supplier, status: "Aguardando concordância", requesterSector: CURRENT.setorPrincipal, requestedById: CURRENT.id, requestedByName: CURRENT.fullName, otherSector: other.setorPrincipal, otherAreaUserId: other.id, otherAreaUserName: other.fullName, requestedAt: todayISO(), otherSectorApproval: { approved: null, byName: null, at: null, comment: "" }, qualityApproval: { approved: null, byName: null, at: null, comment: "" }, resultingContractId: null }; REQUESTS = [r, ...REQUESTS]; return delay({ id: r.id }); },
  decideRequest: async (id, decision, comment) => {
    const r = REQUESTS.find((x) => x.id === id); if (!r) return delay({});
    if (decision === "concordar") { r.status = "Aguardando aprovação da Qualidade"; r.otherSectorApproval = { approved: true, byName: CURRENT.fullName, at: todayISO(), comment }; }
    else if (decision === "recusar") { r.status = "Rejeitado"; r.otherSectorApproval = { approved: false, byName: CURRENT.fullName, at: todayISO(), comment }; }
    else if (decision === "aprovar") { r.status = "Aprovado"; r.qualityApproval = { approved: true, byName: CURRENT.fullName, at: todayISO(), comment }; const c = mkContract({ id: uid("c"), name: r.name, criticality: r.criticality, objective: r.objective, ownerId: r.requestedById, clientSectors: [r.requesterSector], supplierSectors: [r.otherSector], involvedSectors: [r.requesterSector, r.otherSector], lifecycleStatus: "Aguardando preenchimento", part1Name: r.requesterSector, part2Name: r.otherSector, processName: r.name, participants: [{ profile: "Cliente", name: r.requestedByName, userId: r.requestedById }, { profile: "Outra Área", name: r.otherAreaUserName, userId: r.otherAreaUserId }, { profile: "Qualidade", name: CURRENT.fullName, userId: CURRENT.id }], history: [{ date: todayISO() + "T00:00:00", type: "Aprovação", description: "Solicitação aprovada pela Qualidade — aguardando preenchimento.", user: CURRENT.fullName }] }); CONTRACTS = [c, ...CONTRACTS]; r.resultingContractId = c.id; }
    else if (decision === "rejeitar") { r.status = "Rejeitado"; r.qualityApproval = { approved: false, byName: CURRENT.fullName, at: todayISO(), comment }; }
    return delay(clone(r));
  },

  async exportExcel() {
    // Na prévia offline geramos um CSV simples (sem servidor) só para o botão funcionar.
    const rows = [["Contrato", "Status", "Criticidade", "Setores Cliente", "Setores Fornecedor", "Dono", "Situação"]];
    CONTRACTS.forEach((c) => rows.push([c.name, contractStatus(c), c.criticality, (c.clientSectors || []).join(" / "), (c.supplierSectors || []).join(" / "), c.owner, c.lifecycleStatus]));
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "provida-contratos-previa.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return delay({});
  },

  listPendencias: () => delay(pendencias(CURRENT).map(clone)),
  directory: () => delay(USERS.map(clone)),
  listUsers: () => delay(USERS.map(clone)),
  createUser: async (p) => { const u = { id: uid("u"), fullName: p.full_name, email: p.email.toLowerCase(), area: p.area || "", roleTitle: p.role_title || "", status: "Ativo", accessProfile: p.access_profile, setorPrincipal: p.setor_principal || "", scienceSectors: p.science_sectors || [], receivesAck: !!p.receives_ack }; USERS.push(u); return delay(clone(u)); },
  updateUser: async (id, patch) => { const u = USERS.find((x) => x.id === id); if (u) Object.assign(u, { fullName: patch.full_name ?? u.fullName, roleTitle: patch.role_title ?? u.roleTitle, setorPrincipal: patch.setor_principal ?? u.setorPrincipal, accessProfile: patch.access_profile ?? u.accessProfile, scienceSectors: patch.science_sectors ?? u.scienceSectors, receivesAck: patch.receives_ack ?? u.receivesAck, status: patch.status ?? u.status }); return delay(clone(u)); },
  resetPassword: async () => delay(null),
};
