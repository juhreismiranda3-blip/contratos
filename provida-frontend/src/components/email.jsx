/* Pré-visualização do e-mail de alerta ("Ver e-mail") — só exibição. */
import React from "react";
import { T } from "../lib/tokens";
import { LOGO_DATA_URI } from "../lib/tokens";
import { CRITERIA_LABEL } from "../lib/constants";
import { fmtDate } from "../lib/format";
import { Modal } from "./primitives";

export function EmailPreviewModal({ to, subject, onClose, children }) {
  return (
    <Modal title="Pré-visualização do e-mail" onClose={onClose} width={560}>
      <div style={{ border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "10px 14px", borderBottom: `1px solid ${T.border}`, background: "#FAFBFD", fontSize: 12.5 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 3 }}><span style={{ color: T.textMuted, minWidth: 50 }}>De:</span><span style={{ color: T.text }}>Provida Contratos &lt;sistema@provida.com.br&gt;</span></div>
          <div style={{ display: "flex", gap: 6, marginBottom: 3 }}><span style={{ color: T.textMuted, minWidth: 50 }}>Para:</span><span style={{ color: T.text }}>{to}</span></div>
          <div style={{ display: "flex", gap: 6 }}><span style={{ color: T.textMuted, minWidth: 50 }}>Assunto:</span><span style={{ color: T.text, fontWeight: 600 }}>{subject}</span></div>
        </div>
        <div style={{ background: "#fff" }}>{children}</div>
      </div>
      <div style={{ fontSize: 11.5, color: T.textMuted, marginTop: 10 }}>Pré-visualização simulada — este protótipo não envia e-mails reais.</div>
    </Modal>
  );
}
export function AlertEmailBody({ alert }) {
  const rows = [["Período", alert.period], ["Resultado", `${alert.lastPct}%`], ["Meta contratual", `${alert.target}%`], ["Critério", CRITERIA_LABEL[alert.criteria]], ["Prazo para resposta", fmtDate(alert.deadline)]];
  return (
    <div>
      <div style={{ background: T.primary, padding: "18px 22px", textAlign: "center" }}>
        <div style={{ display: "inline-block", background: "#fff", borderRadius: 8, padding: "7px 12px" }}><img src={LOGO_DATA_URI} alt="Provida" style={{ height: 24, display: "block" }} /></div>
      </div>
      <div style={{ padding: "24px 26px" }}>
        <p style={{ fontSize: 14, color: "#1B2733", margin: "0 0 14px" }}>Olá, {alert.managerName.split(" ")[0]},</p>
        <p style={{ fontSize: 14, color: "#1B2733", lineHeight: 1.6, margin: "0 0 18px" }}>O indicador <strong>{alert.slaName}</strong> do contrato <strong>{alert.contractName}</strong> ficou abaixo da meta estabelecida. Confira os detalhes abaixo e registre sua resposta o quanto antes.</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 22 }}>
          <tbody>{rows.map(([k, v]) => <tr key={k} style={{ borderBottom: `1px solid ${T.border}` }}><td style={{ padding: "8px 0", color: T.textMuted }}>{k}</td><td style={{ padding: "8px 0", color: T.text, fontWeight: 600, textAlign: "right" }}>{v}</td></tr>)}</tbody>
        </table>
        <div style={{ textAlign: "center", margin: "22px 0" }}><span style={{ display: "inline-block", background: T.primary, color: "#fff", padding: "11px 26px", borderRadius: 8, fontWeight: 600, fontSize: 13.5 }}>Responder alerta no sistema</span></div>
        <p style={{ fontSize: 11.5, color: T.textMuted, lineHeight: 1.5, margin: "20px 0 0", borderTop: `1px solid ${T.border}`, paddingTop: 14 }}>Este é um e-mail automático do sistema Provida Contratos. Não responda a esta mensagem. Em caso de dúvidas, procure a Gestão da Qualidade.</p>
      </div>
    </div>
  );
}
