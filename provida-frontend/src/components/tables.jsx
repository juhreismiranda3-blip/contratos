/* Tabelas e cartões compartilhados: contratos, solicitações, pendências. */
import React from "react";
import { FileText, ChevronRight, FilePlus2, AlertTriangle, Users2, FileCheck2, CheckCircle2 } from "lucide-react";
import { T } from "../lib/tokens";
import { fmtDate } from "../lib/format";
import { SORT_OPTIONS } from "../lib/constants";
import { StatusBadge, CriticalityBadge, ComplianceIndicator, MiniSparkline, MiniTrend, EmptyState, inputStyle } from "./primitives";

export function SortSelect({ value, onChange }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <span style={{ fontSize: 12, color: T.textMuted, fontWeight: 600 }}>Ordenar por</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "6px 9px", fontSize: 12.5 }}>
        {SORT_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
    </div>
  );
}

/** Espera um array já enriquecido por enrichContracts (contém _status, _series, _last, _delta, _nextDue, _overdue). */
export function ContractsTable({ contracts, onOpen }) {
  if (!contracts.length) return <EmptyState icon={FileText} title="Nenhum contrato encontrado" body="Ajuste os filtros ou a busca para ver outros contratos." />;
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ background: "#FAFBFD" }}>
            {["Contrato", "Status", "Tendência", "Cumprimento", "Responsável", "Vencimento", ""].map((h, i) => (
              <th key={i} style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, color: T.textMuted, fontWeight: 700, letterSpacing: 0.3, textTransform: "uppercase", borderBottom: `1px solid ${T.border}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {contracts.map((c) => (
            <tr key={c.id} onClick={() => onOpen(c.id)} style={{ cursor: "pointer", borderBottom: `1px solid ${T.border}` }} onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFBFD")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <td style={{ padding: "12px 16px" }}>
                <span style={{ fontWeight: 600, color: T.text }}>{c.name}</span>
                <div style={{ fontSize: 11.5, color: T.textMuted, marginTop: 2, display: "flex", alignItems: "center", gap: 5 }}>
                  <CriticalityBadge level={c.criticality} />·{c.involvedSectors.join(" · ")}
                </div>
              </td>
              <td style={{ padding: "12px 16px" }}><StatusBadge status={c._status} /></td>
              <td style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <MiniSparkline values={c._series.slice(-3)} />
                  <MiniTrend delta={c._delta} />
                </div>
              </td>
              <td style={{ padding: "12px 16px", width: 130 }}><ComplianceIndicator pct={c._last} /></td>
              <td style={{ padding: "12px 16px", color: T.textMuted, fontSize: 12.5 }}>{c.owner}</td>
              <td style={{ padding: "12px 16px" }}>
                {c._nextDue ? <span style={{ fontSize: 12, fontWeight: 600, color: c._overdue ? T.bad : T.text }}>{c._overdue ? "Vencido " : ""}{fmtDate(c._nextDue)}</span> : <span style={{ fontSize: 12, color: T.textMuted }}>—</span>}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right" }}><ChevronRight size={16} color={T.textMuted} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tabela simples para as solicitações de novo contrato — usada na visão da Qualidade e em "Suas solicitações" do gestor. */
export function RequestsTable({ requests, onOpen }) {
  if (!requests.length) return <EmptyState icon={FilePlus2} title="Nenhuma solicitação" body="Solicitações de novo contrato intersetorial aparecem aqui." />;
  return (
    <div>
      {requests.map((r) => (
        <button key={r.id} onClick={() => onOpen(r.id)} style={{ width: "100%", textAlign: "left", background: "#fff", border: "none", cursor: "pointer", padding: "12px 18px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: T.text }}>{r.name}</div>
            <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{r.requesterSector} + {r.otherSector} · solicitado por {r.requestedByName} em {fmtDate(r.requestedAt)}</div>
          </div>
          <StatusBadge status={r.status} />
          <ChevronRight size={15} color={T.textMuted} />
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------
   Dashboard (Gestão da Qualidade / Administrador)
--------------------------------------------------------------- */
/** Card único para qualquer item do inbox unificado (alerta ou ciência) — mesma linguagem visual para as duas fontes. */
export function PendenciaCard({ p, onOpen }) {
  const Icon = p.kind === "alerta" ? AlertTriangle : p.kind === "ciencia" ? Users2 : p.kind === "preencher" ? FileCheck2 : FilePlus2;
  const iconColor = p.kind === "alerta" ? T.bad : p.kind === "ciencia" ? T.warn : T.primary;
  return (
    <button onClick={() => onOpen(p)} style={{ width: "100%", textAlign: "left", background: "#fff", border: "none", cursor: "pointer", padding: "13px 18px", borderBottom: `1px solid ${T.border}`, display: "flex", gap: 12, alignItems: "flex-start" }}>
      <Icon size={16} color={iconColor} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: T.text }}>{p.contractName}</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: T.textMuted, whiteSpace: "nowrap" }}>{p.badge}</span>
        </div>
        <div style={{ fontSize: 12.5, color: T.textMuted, marginBottom: 5 }}>{p.detail}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span style={{ fontSize: 12, color: p.overdue ? T.bad : T.textMuted, fontWeight: p.overdue ? 700 : 400 }}>{p.ownerName ? `Responsável: ${p.ownerName} · ` : ""}{p.daysInfo}</span>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: T.primary, display: "flex", alignItems: "center", gap: 3, whiteSpace: "nowrap" }}>{p.ctaLabel} <ChevronRight size={13} /></span>
        </div>
      </div>
    </button>
  );
}
/** Card do inbox vazio — reforça que "zero pendências" é um estado visível, não a ausência de conteúdo. */
export function PendenciasEmpty() {
  return <div style={{ padding: "16px 18px", display: "flex", alignItems: "center", gap: 10 }}><CheckCircle2 size={18} color={T.good} /><span style={{ fontSize: 13.5, color: T.textMuted }}>Nenhuma pendência no momento.</span></div>;
}
