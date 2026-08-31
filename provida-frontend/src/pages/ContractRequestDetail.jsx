/* Tela de tratamento da solicitação (concordância + aprovação da Qualidade). */
import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, X, Clock, ThumbsUp, ThumbsDown } from "lucide-react";
import { T } from "../lib/tokens";
import { fmtDate } from "../lib/format";
import { REQ_AGUARDANDO_CONCORDANCIA, REQ_AGUARDANDO_QUALIDADE, REQ_APROVADO, REQ_REJEITADO } from "../lib/constants";
import { Card, Field, PrimaryButton, DangerButton, StatusBadge, inputStyle } from "../components/primitives";

export function ContractRequestDetail({ request, currentUser, isManager, onBack, onDecide }) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  if (!request) return null;

  const isOtherAreaApprover = request.status === REQ_AGUARDANDO_CONCORDANCIA && request.otherAreaUserName === currentUser.fullName;
  const isQualityApprover = request.status === REQ_AGUARDANDO_QUALIDADE && !isManager;

  const steps = [
    { label: "Solicitado", who: request.requestedByName, at: request.requestedAt, done: true, comment: null },
    { label: `Concordância — ${request.otherSector}`, who: request.otherSectorApproval.byName || request.otherAreaUserName, at: request.otherSectorApproval.at, done: request.otherSectorApproval.approved === true, rejected: request.otherSectorApproval.approved === false, comment: request.otherSectorApproval.comment },
    { label: "Aprovação da Qualidade", who: request.qualityApproval.byName || "Gestão da Qualidade", at: request.qualityApproval.at, done: request.qualityApproval.approved === true, rejected: request.qualityApproval.approved === false, comment: request.qualityApproval.comment },
  ];

  const decide = (decision) => {
    if ((decision === "recusar" || decision === "rejeitar") && !comment.trim()) { setError("Informe o motivo da recusa."); return; }
    onDecide(request.id, decision, comment.trim());
  };

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.textMuted, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 14 }}><ArrowLeft size={15} /> Voltar</button>

      <Card style={{ padding: "20px 22px", marginBottom: 18 }}>
        <div style={{ marginBottom: 8 }}><StatusBadge status={request.status} /></div>
        <h1 className="font-heading" style={{ fontSize: 19, fontWeight: 800, color: T.text, margin: "0 0 6px" }}>{request.name}</h1>
        <p style={{ color: T.textMuted, fontSize: 13.5, margin: "0 0 14px", maxWidth: 620 }}>{request.objective || "Sem objetivo detalhado."}</p>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 12.5, color: T.textMuted }}>
          <span>Setores: <strong style={{ color: T.text }}>{request.requesterSector} + {request.otherSector}</strong></span>
          <span>Fornecedor: {request.supplier}</span>
          <span>Criticidade: {request.criticality}</span>
          <span>Solicitado por {request.requestedByName} em {fmtDate(request.requestedAt)}</span>
        </div>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 14px", fontSize: 14.5, fontWeight: 700, color: T.text }}>Andamento</h3>
        {steps.map((s, i) => (
          <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: i < steps.length - 1 ? `1px solid ${T.border}` : "none" }}>
            {s.done ? <CheckCircle2 size={16} color={T.good} style={{ flexShrink: 0, marginTop: 1 }} /> : s.rejected ? <X size={16} color={T.bad} style={{ flexShrink: 0, marginTop: 1 }} /> : <Clock size={16} color={T.textMuted} style={{ flexShrink: 0, marginTop: 1 }} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: T.text }}>{s.label}</div>
              <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{s.at ? `${s.who} · ${fmtDate(s.at)}` : s.done ? s.who : "Aguardando"}</div>
              {s.comment && <div style={{ fontSize: 12.5, color: T.text, marginTop: 4, fontStyle: "italic" }}>"{s.comment}"</div>}
            </div>
          </div>
        ))}
      </Card>

      {(isOtherAreaApprover || isQualityApprover) ? (
        <Card style={{ padding: "18px 22px" }}>
          <h3 className="font-heading" style={{ margin: "0 0 4px", fontSize: 14.5, fontWeight: 700, color: T.text }}>{isOtherAreaApprover ? "Sua área foi chamada a concordar" : "Aprovação final da Qualidade"}</h3>
          <p style={{ fontSize: 12.5, color: T.textMuted, margin: "4px 0 14px" }}>{isOtherAreaApprover ? "Se concordar, a solicitação segue para aprovação da Qualidade." : "Aprovar publica o contrato e ele passa a valer no sistema."}</p>
          <Field label="Comentário (obrigatório se recusar)"><textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Opcional ao concordar/aprovar" /></Field>
          {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <DangerButton onClick={() => decide(isOtherAreaApprover ? "recusar" : "rejeitar")}><ThumbsDown size={14} /> Recusar</DangerButton>
            <PrimaryButton onClick={() => decide(isOtherAreaApprover ? "concordar" : "aprovar")}><ThumbsUp size={14} /> {isOtherAreaApprover ? "Concordar" : "Aprovar e publicar"}</PrimaryButton>
          </div>
        </Card>
      ) : (
        <Card style={{ padding: "16px 18px", display: "flex", alignItems: "center", gap: 10 }}>
          <Clock size={17} color={T.textMuted} />
          <span style={{ fontSize: 13.5, color: T.textMuted }}>
            {request.status === REQ_APROVADO ? "Solicitação aprovada — o responsável já pode preencher o documento do contrato." : request.status === REQ_REJEITADO ? "Solicitação recusada." : `Aguardando ação de ${request.status === REQ_AGUARDANDO_CONCORDANCIA ? request.otherAreaUserName : "Gestão da Qualidade"}.`}
          </span>
        </Card>
      )}
    </div>
  );
}
