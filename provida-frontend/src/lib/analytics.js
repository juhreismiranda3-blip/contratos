/*
  Analytics de apresentação (tendência, série mensal, ordenação, contadores).
  IMPORTANTE: aqui NÃO mora regra de negócio. O status de cada contrato e de
  cada SLA vem calculado do backend (contract.status / sla.status). Estas
  funções só derivam visualização a partir dos dados já classificados —
  evitando a duplicação de regras que o README pediu para remover.
*/
import { todayISO } from "./format";

/** Série mensal de cumprimento médio do contrato (média dos SLAs por mês). */
export function contractMonthlySeries(contract) {
  const monthsMap = {};
  contract.slas.forEach((sla) => sla.monthlyResults.forEach((r) => {
    const key = `${r.year}-${r.month}`;
    if (!monthsMap[key]) monthsMap[key] = { key, sum: 0, count: 0 };
    monthsMap[key].sum += r.compliancePct; monthsMap[key].count += 1;
  }));
  return Object.values(monthsMap).sort((a, b) => a.key.localeCompare(b.key)).map((m) => Math.round(m.sum / m.count));
}

/** Contagem por status usando o status calculado no backend. */
export function getStatusCounts(contracts) {
  const list = contracts.map((c) => c.status);
  return { Bom: list.filter((s) => s === "Bom").length, Atenção: list.filter((s) => s === "Atenção").length, Crítico: list.filter((s) => s === "Crítico").length };
}

/** Cumprimento médio da carteira (mês atual vs mês anterior) — média numérica pura. */
export function portfolioCompliance(contracts) {
  const currents = [], prevs = [];
  contracts.forEach((c) => c.slas.forEach((s) => {
    const r = s.monthlyResults;
    if (r.length >= 1) currents.push(r[r.length - 1].compliancePct);
    if (r.length >= 2) prevs.push(r[r.length - 2].compliancePct);
  }));
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const current = avg(currents), previous = avg(prevs);
  return { current, previous, delta: current - previous };
}

/** Enriquece contratos com status (do backend), série/tendência e próximo vencimento de alerta. */
export function enrichContracts(contracts, alerts) {
  return contracts.map((c) => {
    const series = contractMonthlySeries(c);
    const last = series[series.length - 1] ?? 0;
    const prev = series.length >= 2 ? series[series.length - 2] : null;
    const delta = prev !== null ? last - prev : null;
    const pendingForContract = alerts.filter((a) => a.contractId === c.id && a.status === "Pendente");
    const nextDue = pendingForContract.length ? pendingForContract.reduce((min, a) => (a.deadline < min ? a.deadline : min), pendingForContract[0].deadline) : null;
    const overdue = nextDue ? String(nextDue).slice(0, 10) < todayISO() : false;
    return { ...c, _status: c.status, _series: series, _last: last, _delta: delta, _nextDue: nextDue, _overdue: overdue };
  });
}

export function sortEnriched(list, sortBy) {
  const order = { Crítico: 0, Atenção: 1, Bom: 2 };
  const arr = [...list];
  if (sortBy === "pior") return arr.sort((a, b) => a._last - b._last);
  if (sortBy === "vencimento") return arr.sort((a, b) => { if (!a._nextDue && !b._nextDue) return 0; if (!a._nextDue) return 1; if (!b._nextDue) return -1; return String(a._nextDue).localeCompare(String(b._nextDue)); });
  return arr.sort((a, b) => order[a._status] - order[b._status] || a._last - b._last);
}
