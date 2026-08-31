/* Painel (Gestão da Qualidade / Administrador). */
import React, { useState } from "react";
import { AlertTriangle, FilePlus2 } from "lucide-react";
import { T } from "../lib/tokens";
import { pluralize, fmtTime } from "../lib/format";
import { getStatusCounts, portfolioCompliance, enrichContracts, sortEnriched } from "../lib/analytics";
import { Card, PrimaryButton, MiniTrend } from "../components/primitives";
import { ContractsTable, RequestsTable, SortSelect, PendenciaCard, PendenciasEmpty } from "../components/tables";

export function Dashboard({ contracts, alerts, requests, pendencias, goToContract, goToAlert, goToRequest, filter, setFilter, currentUser }) {
  const [sortBy, setSortBy] = useState("critico");
  const counts = getStatusCounts(contracts);
  const compliance = portfolioCompliance(contracts);
  const enriched = enrichContracts(contracts, alerts);
  const filtered = sortEnriched(enriched.filter((c) => (filter === "todos" ? true : filter === "alta" ? c.criticality === "Alta" : c._status === filter)), sortBy);

  const attentionCount = counts.Atenção + counts.Crítico;
  const longStanding = contracts.filter((c) => c.slas.some((s) => { const r = s.monthlyResults.slice(-3); return r.length === 3 && r.every((m) => m.compliancePct < s.target); })).length;

  const now = new Date();
  const kpis = [
    { label: "Contratos ativos", value: contracts.length, color: T.text, delta: null },
    { label: "Dentro da meta", value: counts.Bom, color: T.good, delta: null },
    { label: "Em atenção", value: counts.Atenção, color: T.warn, delta: null },
    { label: "Críticos", value: counts.Crítico, color: T.bad, delta: null },
  ];
  const quickFilters = [
    { key: "todos", label: `Todos ${contracts.length}` }, { key: "Bom", label: `Dentro da meta ${counts.Bom}` },
    { key: "Atenção", label: `Atenção ${counts.Atenção}` }, { key: "Crítico", label: `Críticos ${counts.Crítico}` }, { key: "alta", label: "Alta criticidade" },
  ];

  const alertPendCount = pendencias.filter((p) => p.kind === "alerta").length;
  const reqPendCount = pendencias.filter((p) => p.kind === "concordancia" || p.kind === "aprovacao").length;
  const ackPendCount = pendencias.filter((p) => p.kind === "ciencia").length;
  const openPendencia = (p) => (p.kind === "alerta" ? goToAlert(p.refId) : p.kind === "ciencia" || p.kind === "preencher" ? goToContract(p.contractId) : goToRequest(p.refId));
  let cta = null;
  if (alertPendCount > 0) cta = { label: `Resolver alertas (${alertPendCount})`, color: T.bad, onClick: () => openPendencia(pendencias[0]) };
  else if (reqPendCount > 0) cta = { label: `Analisar solicitações (${reqPendCount})`, color: T.primary, onClick: () => openPendencia(pendencias.find((p) => p.kind === "aprovacao" || p.kind === "concordancia")) };
  else if (ackPendCount > 0) cta = { label: `Dar ciência (${ackPendCount})`, color: T.warn, onClick: () => openPendencia(pendencias[0]) };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 6 }}>
        <div>
          <h1 className="font-heading" style={{ fontSize: 21, fontWeight: 800, color: T.text, margin: "0 0 3px" }}>Painel</h1>
          <p style={{ color: T.textMuted, fontSize: 13.5, margin: 0 }}>
            {attentionCount > 0
              ? `${attentionCount} ${pluralize(attentionCount, "contrato exige", "contratos exigem")} atenção hoje.${longStanding > 0 ? ` ${longStanding} ${pluralize(longStanding, "está", "estão")} abaixo da meta há mais de 60 dias.` : ""}`
              : "Todos os contratos estão dentro da meta no momento."}
          </p>
        </div>
        {cta && <PrimaryButton onClick={cta.onClick} style={{ background: cta.color }}>{cta.label} →</PrimaryButton>}
      </div>
      <div style={{ fontSize: 11.5, color: T.textMuted, marginBottom: 18 }}>Atualizado hoje às {fmtTime(now)} · próxima atualização às {fmtTime(new Date(now.getTime() + 15 * 60000))}</div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 18 }}>
        <Card style={{ padding: "16px 18px" }}>
          <div style={{ fontSize: 12.5, color: T.textMuted, fontWeight: 600, marginBottom: 8 }}>Cumprimento médio</div>
          <div className="font-heading" style={{ fontSize: 28, fontWeight: 800, color: T.primary, marginBottom: 4 }}>{compliance.current}%</div>
          <div style={{ fontSize: 11.5, color: T.textMuted }}>Meta 90% · <MiniTrend delta={compliance.delta} /> vs mês anterior</div>
        </Card>
        {kpis.map((k) => (
          <Card key={k.label} style={{ padding: "16px 18px" }}>
            <div style={{ fontSize: 12.5, color: T.textMuted, fontWeight: 600, marginBottom: 8 }}>{k.label}</div>
            <div className="font-heading" style={{ fontSize: 28, fontWeight: 800, color: k.color, marginBottom: 4 }}>{k.value}</div>
            {k.delta != null && <div style={{ fontSize: 11.5 }}><MiniTrend delta={k.delta} /> <span style={{ color: T.textMuted }}>vs mês anterior</span></div>}
          </Card>
        ))}
      </div>

      <Card style={{ padding: 0, overflow: "hidden", marginBottom: 18, borderLeft: pendencias.length ? `3px solid ${T.bad}` : undefined }}>
        <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 9, borderBottom: `1px solid ${T.border}` }}>
          <AlertTriangle size={16} color={pendencias.length ? T.bad : T.textMuted} />
          <span className="font-heading" style={{ fontWeight: 700, fontSize: 14, color: T.text }}>{pendencias.length} {pluralize(pendencias.length, "pendência", "pendências")}</span>
        </div>
        {pendencias.length ? pendencias.map((p) => <PendenciaCard key={p.id} p={p} onOpen={openPendencia} />) : <PendenciasEmpty />}
      </Card>

      {requests.length > 0 && (
        <Card style={{ padding: 0, overflow: "hidden", marginBottom: 18 }}>
          <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 9, borderBottom: `1px solid ${T.border}` }}>
            <FilePlus2 size={16} color={T.primary} />
            <span className="font-heading" style={{ fontWeight: 700, fontSize: 14, color: T.text }}>Solicitações de contrato</span>
          </div>
          <RequestsTable requests={requests} onOpen={goToRequest} />
        </Card>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {quickFilters.map((f) => <button key={f.key} onClick={() => setFilter(f.key)} style={{ padding: "7px 13px", borderRadius: 999, fontSize: 12.5, fontWeight: 600, cursor: "pointer", border: `1px solid ${filter === f.key ? T.primary : T.border}`, background: filter === f.key ? T.primaryLight : "#fff", color: filter === f.key ? T.primary : T.text }}>{f.label}</button>)}
        </div>
        <SortSelect value={sortBy} onChange={setSortBy} />
      </div>

      <Card style={{ overflow: "hidden" }}><ContractsTable contracts={filtered} onOpen={goToContract} /></Card>
    </div>
  );
}
