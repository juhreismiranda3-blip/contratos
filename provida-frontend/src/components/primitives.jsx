/* Primitivas de UI reutilizáveis (badges, cards, modal, botões, inputs). */
import React, { useState } from "react";
import { X, CheckCircle } from "lucide-react";
import { T } from "../lib/tokens";
import { trendColor, fmtDelta } from "../lib/format";

export function StatusBadge({ status }) {
  const map = {
    Bom: { fg: T.good, label: "Bom" }, Atenção: { fg: T.warn, label: "Atenção" }, Crítico: { fg: T.bad, label: "Crítico" },
    Pendente: { fg: T.warn, label: "Pendente" }, Respondido: { fg: T.good, label: "Respondido" },
    Ativo: { fg: T.good, label: "Ativo" }, Inativo: { fg: T.textMuted, label: "Inativo" },
    "Aguardando concordância": { fg: T.warn, label: "Aguardando concordância" },
    "Aguardando aprovação da Qualidade": { fg: T.warn, label: "Aguardando aprovação da Qualidade" },
    Aprovado: { fg: T.good, label: "Aprovado" }, Rejeitado: { fg: T.bad, label: "Rejeitado" },
  };
  const s = map[status] || map.Bom;
  return <span style={{ color: s.fg, fontWeight: 600, fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 6, height: 6, borderRadius: 999, background: s.fg, flexShrink: 0 }} />{s.label}</span>;
}
/** Rótulo neutro (sem cor) — criticidade é um atributo estático do contrato, não um alerta; a cor fica reservada ao status. */
export function CriticalityBadge({ level }) {
  return <span style={{ color: T.textMuted, fontWeight: 500, fontSize: 12 }}>{level}</span>;
}
export function ComplianceIndicator({ pct }) {
  const color = pct >= 91 ? T.good : pct >= 80 ? T.warn : T.bad;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 96 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 999, background: "#EDF1F6", overflow: "hidden" }}><div style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: "100%", background: color, borderRadius: 999 }} /></div>
      <span style={{ fontSize: 12.5, fontWeight: 700, color, minWidth: 34, textAlign: "right" }}>{pct}%</span>
    </div>
  );
}
export function MiniTrend({ delta }) {
  const color = trendColor(delta);
  return <span style={{ fontSize: 12, fontWeight: 700, color, whiteSpace: "nowrap" }}>{fmtDelta(delta)}</span>;
}
export function MiniSparkline({ values }) {
  if (!values || values.length < 2) return <span style={{ fontSize: 11.5, color: T.textMuted }}>—</span>;
  const w = 52, h = 20, pad = 2;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i * (w - pad * 2)) / (values.length - 1);
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return `${x},${y}`;
  }).join(" ");
  const last = values[values.length - 1], prev = values[values.length - 2];
  const color = last > prev ? T.good : last < prev ? T.bad : T.textMuted;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
/** Gráfico de linha próprio (sem depender de lib de gráfico) — usado na evolução de cumprimento do contrato. */
export function ComplianceLineChart({ data }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = 220, padL = 34, padR = 12, padT = 10, padB = 26;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const n = data.length;
  const x = (i) => padL + (n > 1 ? (i * innerW) / (n - 1) : innerW / 2);
  const y = (v) => padT + innerH - (v / 100) * innerH;
  const linePoints = data.map((d, i) => `${x(i)},${y(d.cumprimento)}`).join(" ");
  const areaPoints = `${x(0)},${y(0)} ${linePoints} ${x(n - 1)},${y(0)}`;
  const yTicks = [0, 25, 50, 75, 100];

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={220} preserveAspectRatio="none" style={{ overflow: "visible" }}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#EEF1F6" strokeWidth="1" />
            <text x={padL - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill={T.textMuted}>{t}</text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={y(90)} y2={y(90)} stroke={T.warn} strokeWidth="1" strokeDasharray="4 4" />
        <line x1={padL} x2={W - padR} y1={y(80)} y2={y(80)} stroke={T.bad} strokeWidth="1" strokeDasharray="4 4" />
        <polygon points={areaPoints} fill={T.primary} opacity="0.06" />
        <polyline points={linePoints} fill="none" stroke={T.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover((h) => (h === i ? null : h))}>
            <circle cx={x(i)} cy={y(d.cumprimento)} r={hover === i ? 5 : 3.5} fill={T.primary} stroke="#fff" strokeWidth="1.5" />
            <rect x={x(i) - 14} y={padT} width="28" height={innerH} fill="transparent" />
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill={T.textMuted}>{d.label}</text>
          </g>
        ))}
      </svg>
      {hover != null && (
        <div style={{ position: "absolute", left: `${(x(hover) / W) * 100}%`, top: 0, transform: "translate(-50%, -100%)", background: T.text, color: "#fff", fontSize: 11.5, fontWeight: 600, padding: "4px 9px", borderRadius: 6, whiteSpace: "nowrap", pointerEvents: "none" }}>
          {data[hover].label}: {data[hover].cumprimento}%
        </div>
      )}
    </div>
  );
}
export function EmptyState({ icon: Icon, title, body }) {
  return (
    <div style={{ textAlign: "center", padding: "40px 16px", color: T.textMuted }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: T.primaryLight, color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Icon size={20} /></div>
      <div style={{ fontWeight: 600, color: T.text, fontSize: 14, marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: 13, maxWidth: 320, margin: "0 auto" }}>{body}</div>
    </div>
  );
}
export function Card({ children, style, ...rest }) { return <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 14, ...style }} {...rest}>{children}</div>; }
export function Modal({ title, onClose, children, width = 480 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,32,0.45)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div style={{ background: T.card, borderRadius: 16, width: "100%", maxWidth: width, maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.border}` }}>
          <h3 className="font-heading" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: T.text }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.textMuted, padding: 4, display: "flex" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}
export const inputStyle = { width: "100%", padding: "9px 11px", borderRadius: 9, border: `1px solid ${T.border}`, fontSize: 13.5, fontFamily: "inherit", color: T.text, boxSizing: "border-box", background: "#FBFCFE" };

/** Seletor de múltiplos itens: um dropdown que adiciona chips removíveis. options: [{value,label}]. value: array. */
export function ChipMultiSelect({ options, value, onChange, placeholder = "Adicionar…", disabled }) {
  const selected = value || [];
  const available = options.filter((o) => !selected.includes(o.value));
  const labelOf = (v) => options.find((o) => o.value === v)?.label ?? v;
  return (
    <div>
      <select value="" disabled={disabled || !available.length}
        onChange={(e) => { if (e.target.value) onChange([...selected, e.target.value]); }}
        style={{ ...inputStyle, cursor: available.length ? "pointer" : "default", opacity: available.length ? 1 : 0.6 }}>
        <option value="">{available.length ? placeholder : "Nada mais a adicionar"}</option>
        {available.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {selected.map((v) => (
            <span key={v} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: T.primaryLight, color: T.primary, border: `1px solid ${T.border}`, borderRadius: 999, padding: "4px 10px", fontSize: 12.5, fontWeight: 600 }}>
              {labelOf(v)}
              <button type="button" onClick={() => onChange(selected.filter((x) => x !== v))} style={{ background: "none", border: "none", cursor: "pointer", color: T.primary, display: "flex", padding: 0 }}><X size={12} /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export const labelStyle = { display: "block", fontSize: 12.5, fontWeight: 600, color: T.textMuted, marginBottom: 5 };
export function Field({ label, children }) { return <div style={{ marginBottom: 14 }}><label style={labelStyle}>{label}</label>{children}</div>; }
export function PrimaryButton({ children, style, ...rest }) { return <button style={{ background: T.primary, color: "#fff", border: "none", borderRadius: 9, padding: "9px 16px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, ...style }} {...rest}>{children}</button>; }
export function GhostButton({ children, style, ...rest }) { return <button style={{ background: "#fff", color: T.text, border: `1px solid ${T.border}`, borderRadius: 9, padding: "9px 16px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, ...style }} {...rest}>{children}</button>; }
export function DangerButton({ children, style, ...rest }) { return <button style={{ background: "#fff", color: T.bad, border: `1px solid ${T.border}`, borderRadius: 9, padding: "9px 16px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, ...style }} {...rest}>{children}</button>; }
export function Toast({ toast }) {
  if (!toast) return null;
  return <div style={{ position: "fixed", top: 18, right: 18, zIndex: 100, background: T.text, color: "#fff", padding: "11px 18px", borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: "0 10px 30px rgba(0,0,0,0.25)", display: "flex", alignItems: "center", gap: 8 }}><CheckCircle size={15} color={T.accentFrom} />{toast}</div>;
}
