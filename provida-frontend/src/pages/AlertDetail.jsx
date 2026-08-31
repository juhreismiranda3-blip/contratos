/* Tratamento de alerta de SLA (detalhe + resposta). */
import React, { useState } from "react";
import { ArrowLeft, Clock, Send, Mail, RotateCcw, ShieldAlert, CheckCircle2 } from "lucide-react";
import { T } from "../lib/tokens";
import { fmtDate, todayISO } from "../lib/format";
import { CRITERIA_LABEL, DECISIONS } from "../lib/constants";
import { Card, Modal, Field, PrimaryButton, GhostButton, StatusBadge, inputStyle } from "../components/primitives";
import { EmailPreviewModal, AlertEmailBody } from "../components/email";

export function AlertDetail({ alert, contract, users, onBack, onResend, onRespond, onOpenContract, currentUser, isManager }) {
  const [showRespond, setShowRespond] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [pendingResponse, setPendingResponse] = useState(null);
  const [success, setSuccess] = useState(false);
  if (!alert) return null;
  const overdue = alert.status === "Pendente" && new Date(alert.deadline) < new Date(todayISO());
  const managerEmail = users.find((u) => u.fullName === alert.managerName)?.email || "e-mail não cadastrado";
  const handleSubmitForm = (data) => { setPendingResponse(data); setShowRespond(false); setShowConfirm(true); };
  const handleConfirm = () => { onRespond(alert.id, pendingResponse); setShowConfirm(false); setSuccess(true); };

  if (success) {
    return (
      <div style={{ maxWidth: 480, margin: "60px auto", textAlign: "center" }}>
        <div style={{ width: 56, height: 56, borderRadius: 999, background: T.goodBg, color: T.good, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}><CheckCircle2 size={28} /></div>
        <h2 className="font-heading" style={{ fontSize: 18, fontWeight: 800, color: T.text, margin: "0 0 8px" }}>Resposta enviada</h2>
        <p style={{ color: T.textMuted, fontSize: 13.5, margin: "0 0 22px" }}>O alerta foi marcado como respondido e os envolvidos selecionados foram notificados.</p>
        <PrimaryButton onClick={onBack}>Voltar</PrimaryButton>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.textMuted, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 14 }}><ArrowLeft size={15} /> Voltar</button>

      <Card style={{ padding: "20px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8, flexWrap: "wrap" }}>
          <StatusBadge status={alert.status} /><span style={{ fontSize: 12, fontWeight: 600, color: T.textMuted }}>{CRITERIA_LABEL[alert.criteria]}</span>
          {overdue && <span style={{ fontSize: 11.5, fontWeight: 700, color: T.bad, display: "flex", alignItems: "center", gap: 4 }}><Clock size={13} /> Prazo vencido</span>}
        </div>
        <h1 className="font-heading" style={{ fontSize: 19, fontWeight: 800, color: T.text, margin: "0 0 4px" }}>{alert.slaName}</h1>
        <button onClick={onOpenContract} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: T.primary, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>{alert.contractName} →</button>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, marginTop: 8 }}>
          {[{ label: "Período", value: alert.period }, { label: "Meta", value: `${alert.target}%` }, { label: "Último resultado", value: `${alert.lastPct}%` }, { label: "Limite crítico", value: "80%" }, { label: "Responsável", value: alert.managerName }, { label: "Prazo de resposta", value: fmtDate(alert.deadline) }].map((item) => (
            <div key={item.label} style={{ background: T.bg, borderRadius: 10, padding: "10px 12px" }}><div style={{ fontSize: 10.5, color: T.textMuted, fontWeight: 700, textTransform: "uppercase", marginBottom: 3 }}>{item.label}</div><div style={{ fontSize: 13.5, fontWeight: 700, color: T.text }}>{item.value}</div></div>
          ))}
        </div>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}><Send size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Histórico de envios</h3></div>
          <div style={{ display: "flex", gap: 8 }}>
            <GhostButton onClick={() => setShowEmail(true)} style={{ padding: "6px 12px", fontSize: 12.5 }}><Mail size={13} /> Ver e-mail</GhostButton>
            {alert.status === "Pendente" && !isManager && <GhostButton onClick={() => onResend(alert.id)} style={{ padding: "6px 12px", fontSize: 12.5 }}><RotateCcw size={13} /> Reenviar alerta</GhostButton>}
          </div>
        </div>
        {alert.sendHistory.map((s, i) => <div key={i} style={{ display: "flex", gap: 12, padding: "8px 0", borderBottom: i < alert.sendHistory.length - 1 ? `1px solid ${T.border}` : "none", fontSize: 13 }}><div style={{ minWidth: 78, color: T.textMuted, fontSize: 12 }}>{fmtDate(s.date)}</div><div style={{ color: T.text }}>{s.note}</div></div>)}
        {alert.resendCount > 0 && <div style={{ fontSize: 12, color: T.textMuted, marginTop: 8 }}>Reenviado {alert.resendCount}x.</div>}
      </Card>

      {alert.status === "Pendente" ? (
        <Card style={{ padding: "18px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}><ShieldAlert size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Resposta ao alerta</h3></div>
          <p style={{ fontSize: 12.5, color: T.textMuted, margin: "4px 0 14px" }}>Registre um parecer, uma decisão e, se necessário, um plano de ação.</p>
          <PrimaryButton onClick={() => setShowRespond(true)}><Send size={14} /> Responder alerta</PrimaryButton>
        </Card>
      ) : (
        <Card style={{ padding: "18px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}><CheckCircle2 size={16} color={T.good} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Resposta registrada</h3></div>
          <div style={{ fontSize: 13, color: T.text, marginBottom: 10 }}><strong>Parecer:</strong> {alert.response.opinion}</div>
          <div style={{ fontSize: 13, color: T.text, marginBottom: 10 }}><strong>Decisão:</strong> {alert.response.decision}</div>
          {alert.response.action && <div style={{ fontSize: 13, color: T.text, marginBottom: 10 }}><strong>Ação:</strong> {alert.response.action} — prazo {fmtDate(alert.response.actionDeadline)}</div>}
          {alert.response.observations && <div style={{ fontSize: 13, color: T.text, marginBottom: 10 }}><strong>Observações:</strong> {alert.response.observations}</div>}
          <div style={{ fontSize: 12, color: T.textMuted }}>Respondido por {users.find((u) => u.id === alert.response.respondedById)?.fullName || "—"} em {fmtDate(alert.response.respondedAt)} · Comunicado a: {(alert.response.recipientIds || []).map((id) => users.find((u) => u.id === id)?.fullName || id).join(", ")}</div>
        </Card>
      )}

      {showRespond && <RespondAlertModal users={users} onClose={() => setShowRespond(false)} onSubmit={handleSubmitForm} />}
      {showEmail && (
        <EmailPreviewModal to={managerEmail} subject={`[Provida Contratos] Alerta de SLA: ${alert.slaName} abaixo da meta`} onClose={() => setShowEmail(false)}>
          <AlertEmailBody alert={alert} />
        </EmailPreviewModal>
      )}
      {showConfirm && (
        <Modal title="Confirmar envio da resposta" onClose={() => setShowConfirm(false)}>
          <p style={{ fontSize: 13.5, color: T.text, marginBottom: 16 }}>Confira o resumo antes de confirmar. Após o envio, os envolvidos selecionados serão notificados e o alerta será marcado como respondido.</p>
          <div style={{ background: T.bg, borderRadius: 10, padding: "12px 14px", fontSize: 12.5, marginBottom: 16 }}>
            <div style={{ marginBottom: 6 }}><strong>Decisão:</strong> {pendingResponse.decision}</div>
            {pendingResponse.action && <div style={{ marginBottom: 6 }}><strong>Ação:</strong> {pendingResponse.action} (prazo {fmtDate(pendingResponse.actionDeadline)})</div>}
            <div><strong>Envolvidos:</strong> {pendingResponse.recipientNames.join(", ")}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><GhostButton onClick={() => { setShowConfirm(false); setShowRespond(true); }}>Voltar e editar</GhostButton><PrimaryButton onClick={handleConfirm}><Send size={14} /> Confirmar envio</PrimaryButton></div>
        </Modal>
      )}
    </div>
  );
}

export function RespondAlertModal({ users, onClose, onSubmit }) {
  const [opinion, setOpinion] = useState("");
  const [decision, setDecision] = useState(DECISIONS[0]);
  const [action, setAction] = useState("");
  const [actionDeadline, setActionDeadline] = useState("");
  const [observations, setObservations] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [error, setError] = useState("");
  const activeUsers = users.filter((u) => u.status === "Ativo");
  const toggleRecipient = (id) => setRecipients((r) => r.includes(id) ? r.filter((n) => n !== id) : [...r, id]);
  const submit = () => {
    if (!opinion.trim()) { setError("Informe o parecer."); return; }
    if (!decision) { setError("Selecione a decisão."); return; }
    if (action.trim() && !actionDeadline) { setError("Informe o prazo da ação."); return; }
    if (recipients.length === 0) { setError("Selecione ao menos um envolvido a comunicar."); return; }
    const recipientNames = recipients.map((id) => activeUsers.find((u) => u.id === id)?.fullName).filter(Boolean);
    onSubmit({ opinion: opinion.trim(), decision, action: action.trim(), actionDeadline, observations: observations.trim(), recipientIds: recipients, recipientNames });
  };
  return (
    <Modal title="Responder alerta de SLA" onClose={onClose} width={540}>
      <Field label="Parecer *"><textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={opinion} onChange={(e) => setOpinion(e.target.value)} placeholder="Explique o motivo do resultado abaixo da meta" /></Field>
      <Field label="Decisão *"><select style={inputStyle} value={decision} onChange={(e) => setDecision(e.target.value)}>{DECISIONS.map((d) => <option key={d}>{d}</option>)}</select></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Ação corretiva (opcional)"><input style={inputStyle} value={action} onChange={(e) => setAction(e.target.value)} placeholder="Ex.: revisar processo com fornecedor" /></Field><Field label="Prazo da ação"><input type="date" style={inputStyle} value={actionDeadline} onChange={(e) => setActionDeadline(e.target.value)} disabled={!action.trim()} /></Field></div>
      <Field label="Observações"><textarea style={{ ...inputStyle, minHeight: 55, resize: "vertical" }} value={observations} onChange={(e) => setObservations(e.target.value)} placeholder="Opcional" /></Field>
      <Field label="Envolvidos a comunicar *">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {activeUsers.map((u) => (
            <label key={u.id} style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${recipients.includes(u.id) ? T.primary : T.border}`, background: recipients.includes(u.id) ? T.primaryLight : "#fff", borderRadius: 999, padding: "5px 11px", fontSize: 12.5, cursor: "pointer" }}>
              <input type="checkbox" checked={recipients.includes(u.id)} onChange={() => toggleRecipient(u.id)} style={{ margin: 0 }} />{u.fullName}
            </label>
          ))}
        </div>
      </Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Continuar</PrimaryButton></div>
    </Modal>
  );
}
