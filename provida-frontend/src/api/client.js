/*
  Cliente HTTP do backend FastAPI (provida-backend).

  - Guarda o JWT no localStorage (funciona fora do artifact, ao contrário do
    window.storage do protótipo).
  - Faz o de/para snake_case (backend) -> camelCase (front), de modo que os
    componentes continuem consumindo exatamente o mesmo shape de antes — só a
    origem dos dados mudou.
  - O status do contrato/SLA e o inbox de pendências já vêm calculados do
    backend; o front não recalcula mais nenhuma regra de negócio.
*/

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TOKEN_KEY = "provida-token";
const USER_KEY = "provida-user";

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function getStoredUser() {
  try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Erro que carrega o status HTTP e a mensagem do backend (detail). */
export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

/** Dispara o download de um Blob no navegador. */
export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function request(path, { method = "GET", body, params } = {}) {
  const url = new URL(BASE_URL + path);
  if (params) Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null) url.searchParams.set(k, v); });

  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });

  if (res.status === 401) { clearSession(); throw new ApiError("Sessão expirada. Entre novamente.", 401); }
  if (!res.ok) {
    let detail = `Erro ${res.status}`;
    try { const data = await res.json(); if (data?.detail) detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail); } catch { /* corpo não-JSON */ }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) return null;
  return res.json();
}

/* ---------------------------------------------------------------
   Mappers snake_case (backend) -> camelCase (front)
--------------------------------------------------------------- */
export function mapUser(u) {
  if (!u) return null;
  return {
    id: u.id, fullName: u.full_name, email: u.email, area: u.area ?? "",
    roleTitle: u.role_title ?? "", status: u.status, accessProfile: u.access_profile,
    setorPrincipal: u.setor_principal ?? "", scienceSectors: u.science_sectors ?? [],
    receivesAck: u.receives_ack ?? false,
  };
}

function mapSla(s) {
  return {
    id: s.id, name: s.name, type: s.type, target: s.target, unit: s.unit, status: s.status,
    monthlyResults: (s.monthly_results ?? []).map((r) => ({
      year: r.year, month: r.month, total: r.total, withinTarget: r.within_target, compliancePct: r.compliance_pct,
    })),
  };
}

export function mapContract(c) {
  return {
    id: c.id, name: c.name, client: c.client, supplier: c.supplier, criticality: c.criticality,
    objective: c.objective, owner: c.owner_name, ownerId: c.owner_id,
    lifecycleStatus: c.lifecycle_status, version: c.version,
    involvedSectors: c.involved_sectors ?? [], documentCode: c.document_code ?? "",
    clientSectors: c.client_sectors ?? [], supplierSectors: c.supplier_sectors ?? [],
    status: c.status,
    processName: c.process_name ?? "", keyword: c.keyword ?? "", meetingDate: c.meeting_date ?? "",
    part1Name: c.part1_name ?? "", part1Location: c.part1_location ?? "", part2Name: c.part2_name ?? "",
    responsibles: c.responsibles ?? [], party1Responsibilities: c.party1_responsibilities ?? [],
    party2Responsibilities: c.party2_responsibilities ?? [], revisionDate: c.revision_date ?? "",
    versionHistory: c.version_history ?? [],
    slas: (c.slas ?? []).map(mapSla),
    participants: (c.participants ?? []).map((p) => ({ profile: p.profile, name: p.user_name, userId: p.user_id })),
    acknowledgments: (c.acknowledgments ?? []).map((a) => ({ profile: a.profile, userName: a.user_name, acknowledgedAt: a.acknowledged_at, action: a.action })),
    nonConformities: (c.non_conformities ?? []).map((nc) => ({ date: nc.date, description: nc.description, severity: nc.severity })),
    history: (c.history ?? []).map((h) => ({ date: h.date, type: h.type, description: h.description, user: h.user_name })),
  };
}

export function mapAlert(a) {
  return {
    id: a.id, contractId: a.contract_id, slaId: a.sla_id, contractName: a.contract_name, slaName: a.sla_name,
    criteria: a.criteria, status: a.status, target: a.target, unit: a.unit, period: a.period, lastPct: a.last_pct,
    managerId: a.manager_id, managerName: a.manager_name, emittedAt: a.emitted_at, deadline: a.deadline,
    resendCount: a.resend_count, sendHistory: a.send_history ?? [],
    response: a.response ? {
      opinion: a.response.opinion, decision: a.response.decision, action: a.response.action,
      actionDeadline: a.response.actionDeadline, observations: a.response.observations,
      recipientIds: a.response.recipientIds ?? [], respondedById: a.response.respondedById, respondedAt: a.response.respondedAt,
    } : null,
  };
}

function mapApproval(x) { return { approved: x?.approved ?? null, byName: x?.by_name ?? null, at: x?.at ?? null, comment: x?.comment ?? "" }; }

export function mapRequest(r) {
  return {
    id: r.id, name: r.name, objective: r.objective ?? "", criticality: r.criticality, supplier: r.supplier,
    status: r.status, requesterSector: r.requester_sector, requestedById: r.requested_by_id,
    requestedByName: r.requested_by_name, otherSector: r.other_sector, otherAreaUserId: r.other_area_user_id,
    otherAreaUserName: r.other_area_user_name, requestedAt: r.requested_at,
    otherSectorApproval: mapApproval(r.other_sector_approval), qualityApproval: mapApproval(r.quality_approval),
    resultingContractId: r.resulting_contract_id,
  };
}

export function mapPendencia(p) {
  return {
    id: p.id, kind: p.kind, refId: p.ref_id, contractId: p.contract_id, contractName: p.contract_name,
    badge: p.badge, detail: p.detail, ownerName: p.owner_name, daysInfo: p.days_info, overdue: p.overdue,
    priority: p.priority, ctaLabel: p.cta_label,
  };
}

/* ---------------------------------------------------------------
   Endpoints
--------------------------------------------------------------- */
export const api = {
  async login(email, password) {
    const data = await request("/auth/login", { method: "POST", body: { email, password } });
    const user = mapUser(data.user);
    setSession(data.access_token, user);
    return user;
  },

  listContracts: (publishedOnly = false) => request("/contracts", { params: { published_only: publishedOnly } }).then((cs) => cs.map(mapContract)),
  getContract: (id) => request(`/contracts/${id}`).then(mapContract),
  createContract: (payload) => request("/contracts", { method: "POST", body: payload }),
  fillContract: (id, payload) => request(`/contracts/${id}/fill`, { method: "POST", body: payload }),
  acknowledge: (id, profile) => request(`/contracts/${id}/acknowledge`, { method: "POST", params: { profile } }),
  addNonConformity: (id, payload) => request(`/contracts/${id}/non-conformities`, { method: "POST", body: payload }),
  addSla: (id, payload) => request(`/contracts/${id}/slas`, { method: "POST", body: payload }),
  addResult: (slaId, payload) => request(`/contracts/slas/${slaId}/results`, { method: "POST", body: payload }),

  listAlerts: () => request("/alerts").then((as) => as.map(mapAlert)),
  respondAlert: (id, payload) => request(`/alerts/${id}/respond`, { method: "POST", body: payload }),
  resendAlert: (id) => request(`/alerts/${id}/resend`, { method: "POST" }),

  listRequests: () => request("/contract-requests").then((rs) => rs.map(mapRequest)),
  createRequest: (payload) => request("/contract-requests", { method: "POST", body: payload }),
  decideRequest: (id, decision, comment) => request(`/contract-requests/${id}/decide`, { method: "POST", params: { decision }, body: { comment } }),

  listPendencias: () => request("/pendencias").then((ps) => ps.map(mapPendencia)),

  async exportExcel() {
    const res = await fetch(BASE_URL + "/export/excel", { headers: { Authorization: `Bearer ${getToken()}` } });
    if (res.status === 401) { clearSession(); throw new ApiError("Sessão expirada. Entre novamente.", 401); }
    if (!res.ok) throw new ApiError("Não foi possível exportar a planilha.", res.status);
    const blob = await res.blob();
    triggerDownload(blob, `provida-contratos-${new Date().toISOString().slice(0, 10)}.xlsx`);
  },

  directory: () => request("/users/directory").then((us) => us.map(mapUser)),
  listUsers: () => request("/users").then((us) => us.map(mapUser)),
  createUser: (payload) => request("/users", { method: "POST", body: payload }),
  updateUser: (id, payload) => request(`/users/${id}`, { method: "PATCH", body: payload }),
  resetPassword: (id, newPassword) => request(`/users/${id}/reset-password`, { method: "POST", body: { new_password: newPassword } }),
};
