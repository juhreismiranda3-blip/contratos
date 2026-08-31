/* Detalhe do contrato + preenchimento do documento + modais (SLA, resultado, NC). */
import React, { useState, useMemo } from "react";
import {
  ArrowLeft, Building2, FileCheck2, AlertTriangle, ChevronRight, TrendingUp,
  ListChecks, ShieldAlert, Users2, CheckCircle2, History as HistoryIcon, Plus, X,
} from "lucide-react";
import { T } from "../lib/tokens";
import { fmtDate, fmtMonth, todayISO, addDaysISO, generateDocCode, initialsOf } from "../lib/format";
import { LIFECYCLE_AGUARDANDO_PREENCHIMENTO, AGREEMENT_CRITERIA } from "../lib/constants";
import {
  Card, Modal, Field, PrimaryButton, GhostButton, StatusBadge, CriticalityBadge,
  ComplianceIndicator, ComplianceLineChart, EmptyState, inputStyle,
} from "../components/primitives";

export function AcknowledgmentSection({ contract, currentUser, onAck }) {
  return (
    <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}><Users2 size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Ciência dos participantes</h3><span style={{ fontSize: 11.5, color: T.textMuted, marginLeft: 4 }}>versão {contract.version}</span></div>
      {contract.participants.map((p, i) => {
        const ack = contract.acknowledgments.find((a) => a.userName === p.name);
        const canAck = p.name === currentUser.fullName && !ack;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < contract.participants.length - 1 ? `1px solid ${T.border}` : "none" }}>
            <div style={{ width: 30, height: 30, borderRadius: 999, background: T.primaryLight, color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>{initialsOf(p.name)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{p.name} <span style={{ fontWeight: 500, color: T.textMuted }}>· {p.profile}</span></div>
              <div style={{ fontSize: 12, color: T.textMuted, marginTop: 1 }}>{ack ? `Ciência registrada em ${fmtDate(ack.acknowledgedAt)}` : "Ciência pendente"}</div>
            </div>
            {ack ? <StatusBadge status="Respondido" /> : canAck ? <GhostButton onClick={() => onAck(p.profile)} style={{ padding: "6px 12px", fontSize: 12 }}><CheckCircle2 size={14} /> Registrar ciência</GhostButton> : <StatusBadge status="Pendente" />}
          </div>
        );
      })}
    </Card>
  );
}

/* ---------------------------------------------------------------
   Detalhe do contrato
--------------------------------------------------------------- */
/** Uma linha dinâmica (setor+nome+função, ou responsabilidade+gerenciamento) com botão de remover. */
export function DynamicRow({ children, onRemove }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}>
      <div style={{ flex: 1, display: "grid", gap: 8 }}>{children}</div>
      <button type="button" onClick={onRemove} style={{ background: "none", border: "none", cursor: "pointer", color: T.textMuted, padding: 8, display: "flex", flexShrink: 0 }}><X size={15} /></button>
    </div>
  );
}

/** Formulário que o responsável (solicitante) preenche depois que a Qualidade aprova — segue a estrutura real dos contratos intersetoriais Provida (partes, responsáveis por setor, responsabilidades com ferramenta de gerenciamento, revisão, versão). */
export function ContractFillForm({ contract, currentUser, onBack, onPublish }) {
  const [processName, setProcessName] = useState(contract.processName || contract.name);
  const [keyword, setKeyword] = useState(contract.keyword || contract.processName || contract.name);
  const [meetingDate, setMeetingDate] = useState(contract.meetingDate || todayISO());
  const [part1Name, setPart1Name] = useState(contract.part1Name || "");
  const [part1Location, setPart1Location] = useState(contract.part1Location || "");
  const [part2Name, setPart2Name] = useState(contract.part2Name || "");
  const [objective, setObjective] = useState(contract.objective || "");
  const [responsibles, setResponsibles] = useState(contract.responsibles?.length ? contract.responsibles : [{ sector: "", personName: "", roleTitle: "" }]);
  const [party1Resp, setParty1Resp] = useState(contract.party1Responsibilities?.length ? contract.party1Responsibilities : [{ description: "", managementTool: "" }]);
  const [party2Resp, setParty2Resp] = useState(contract.party2Responsibilities?.length ? contract.party2Responsibilities : [{ description: "", managementTool: "" }]);
  const [revisionDate, setRevisionDate] = useState(contract.revisionDate || addDaysISO(todayISO(), 730));
  const [documentCode, setDocumentCode] = useState(contract.documentCode || "");
  const [error, setError] = useState("");

  const updateRow = (setter) => (i, field, value) => setter((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  const addRow = (setter, empty) => () => setter((rows) => [...rows, empty]);
  const removeRow = (setter) => (i) => setter((rows) => rows.filter((_, idx) => idx !== i));

  const submit = () => {
    if (!processName.trim() || !part1Name.trim() || !part2Name.trim()) { setError("Preencha o nome do processo e as duas partes envolvidas."); return; }
    if (!responsibles.some((r) => r.sector.trim() && r.personName.trim())) { setError("Cadastre ao menos um responsável por setor."); return; }
    if (!revisionDate) { setError("Informe a data de revisão do contrato."); return; }
    onPublish(contract.id, {
      process_name: processName.trim(), keyword: keyword.trim(), meeting_date: meetingDate || null,
      part1_name: part1Name.trim(), part1_location: part1Location.trim(), part2_name: part2Name.trim(),
      objective: objective.trim(),
      responsibles: responsibles.filter((r) => r.sector.trim() && r.personName.trim()),
      party1_responsibilities: party1Resp.filter((r) => r.description.trim()),
      party2_responsibilities: party2Resp.filter((r) => r.description.trim()),
      revision_date: revisionDate, document_code: documentCode.trim() || generateDocCode(part1Name),
    });
  };

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.textMuted, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 14 }}><ArrowLeft size={15} /> Voltar</button>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}><FileCheck2 size={17} color={T.primary} /><StatusBadge status={LIFECYCLE_AGUARDANDO_PREENCHIMENTO} /></div>
        <h1 className="font-heading" style={{ fontSize: 19, fontWeight: 800, color: T.text, margin: "0 0 6px" }}>Preencher documento do contrato</h1>
        <p style={{ fontSize: 13, color: T.textMuted, margin: 0 }}>Solicitação aprovada pela Qualidade. Como responsável ({currentUser.fullName}), preencha as informações abaixo seguindo o modelo padrão dos contratos intersetoriais Provida.</p>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 14px", fontSize: 14.5, fontWeight: 700, color: T.text }}>1. Identificação</h3>
        <Field label="Nome do processo"><input style={inputStyle} value={processName} onChange={(e) => setProcessName(e.target.value)} /></Field>
        <Field label="Palavra-chave"><input style={inputStyle} value={keyword} onChange={(e) => setKeyword(e.target.value)} /></Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Requerente"><input style={{ ...inputStyle, background: T.bg, color: T.textMuted }} value={currentUser.fullName} disabled /></Field>
          <Field label="Data da reunião"><input type="date" style={inputStyle} value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} /></Field>
        </div>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 14px", fontSize: 14.5, fontWeight: 700, color: T.text }}>2. Partes</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Parte 1"><input style={inputStyle} value={part1Name} onChange={(e) => setPart1Name(e.target.value)} placeholder="Ex.: Gestão de Pessoas" /></Field>
          <Field label="Localização da parte 1 (opcional)"><input style={inputStyle} value={part1Location} onChange={(e) => setPart1Location(e.target.value)} placeholder="Ex.: Bloco B 2º Andar" /></Field>
        </div>
        <Field label="Parte 2"><input style={inputStyle} value={part2Name} onChange={(e) => setPart2Name(e.target.value)} placeholder="Ex.: Setores de Atendimento, Administrativos e de Apoio" /></Field>
        <Field label="Objetivo"><textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={objective} onChange={(e) => setObjective(e.target.value)} /></Field>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 4px", fontSize: 14.5, fontWeight: 700, color: T.text }}>3. Responsáveis por setor</h3>
        <p style={{ fontSize: 12, color: T.textMuted, margin: "0 0 12px" }}>Cada contrato tem seu próprio número de setores — adicione quantos forem necessários.</p>
        {responsibles.map((r, i) => (
          <DynamicRow key={i} onRemove={() => removeRow(setResponsibles)(i)}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <input style={inputStyle} value={r.sector} onChange={(e) => updateRow(setResponsibles)(i, "sector", e.target.value)} placeholder="Setor" />
              <input style={inputStyle} value={r.personName} onChange={(e) => updateRow(setResponsibles)(i, "personName", e.target.value)} placeholder="Nome do responsável" />
              <input style={inputStyle} value={r.roleTitle} onChange={(e) => updateRow(setResponsibles)(i, "roleTitle", e.target.value)} placeholder="Função" />
            </div>
          </DynamicRow>
        ))}
        <GhostButton onClick={addRow(setResponsibles, { sector: "", personName: "", roleTitle: "" })} style={{ padding: "6px 12px", fontSize: 12.5 }}><Plus size={13} /> Adicionar setor responsável</GhostButton>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 4px", fontSize: 14.5, fontWeight: 700, color: T.text }}>4. Acordo entre as partes</h3>
        <p style={{ fontSize: 12, color: T.textMuted, margin: "0 0 10px" }}>Critérios padrão considerados em todo contrato intersetorial.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {AGREEMENT_CRITERIA.map((c) => <span key={c} style={{ fontSize: 12, color: T.text, border: `1px solid ${T.border}`, borderRadius: 999, padding: "4px 12px" }}>{c}</span>)}
        </div>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 4px", fontSize: 14.5, fontWeight: 700, color: T.text }}>5. Responsabilidades — {part1Name || "Parte 1"}</h3>
        <p style={{ fontSize: 12, color: T.textMuted, margin: "0 0 12px" }}>Cada item pode indicar a ferramenta usada para gerenciar aquela atividade (ex.: Sênior, RHGestor, protocolo físico).</p>
        {party1Resp.map((r, i) => (
          <DynamicRow key={i} onRemove={() => removeRow(setParty1Resp)(i)}>
            <input style={inputStyle} value={r.description} onChange={(e) => updateRow(setParty1Resp)(i, "description", e.target.value)} placeholder="Descrição da responsabilidade" />
            <input style={inputStyle} value={r.managementTool} onChange={(e) => updateRow(setParty1Resp)(i, "managementTool", e.target.value)} placeholder="Gerenciamento (ferramenta/sistema) — opcional" />
          </DynamicRow>
        ))}
        <GhostButton onClick={addRow(setParty1Resp, { description: "", managementTool: "" })} style={{ padding: "6px 12px", fontSize: 12.5 }}><Plus size={13} /> Adicionar responsabilidade</GhostButton>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 4px", fontSize: 14.5, fontWeight: 700, color: T.text }}>6. Responsabilidades — {part2Name || "Parte 2"}</h3>
        {party2Resp.map((r, i) => (
          <DynamicRow key={i} onRemove={() => removeRow(setParty2Resp)(i)}>
            <input style={inputStyle} value={r.description} onChange={(e) => updateRow(setParty2Resp)(i, "description", e.target.value)} placeholder="Descrição da responsabilidade" />
            <input style={inputStyle} value={r.managementTool} onChange={(e) => updateRow(setParty2Resp)(i, "managementTool", e.target.value)} placeholder="Gerenciamento (ferramenta/sistema) — opcional" />
          </DynamicRow>
        ))}
        <GhostButton onClick={addRow(setParty2Resp, { description: "", managementTool: "" })} style={{ padding: "6px 12px", fontSize: 12.5 }}><Plus size={13} /> Adicionar responsabilidade</GhostButton>
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <h3 className="font-heading" style={{ margin: "0 0 14px", fontSize: 14.5, fontWeight: 700, color: T.text }}>7. Revisão e controle de versão</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Data de revisão do contrato"><input type="date" style={inputStyle} value={revisionDate} onChange={(e) => setRevisionDate(e.target.value)} /></Field>
          <Field label="Código do documento (opcional — gerado automaticamente se vazio)"><input style={inputStyle} value={documentCode} onChange={(e) => setDocumentCode(e.target.value)} placeholder={generateDocCode(part1Name)} /></Field>
        </div>
        <div style={{ fontSize: 12, color: T.textMuted }}>Versão 01 · Elaboração do documento · {fmtDate(todayISO())}</div>
      </Card>

      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 14 }}>{error}</div>}
      <PrimaryButton onClick={submit}><FileCheck2 size={15} /> Publicar contrato</PrimaryButton>
    </div>
  );
}

export function ContractDetail({ contract, onBack, onFill, onAddSla, onAddResult, onAddNc, onAck, contractAlerts, goToAlert, showToast, currentUser, isManager }) {
  const [showAddSla, setShowAddSla] = useState(false);
  const [showAddResult, setShowAddResult] = useState(null);
  const [showAddNC, setShowAddNC] = useState(false);

  const publishContract = (contractId, filled) => { onFill(contractId, filled); };

  const chartData = useMemo(() => {
    const monthsMap = {};
    contract.slas.forEach((sla) => sla.monthlyResults.forEach((r) => { const key = `${r.year}-${r.month}`; if (!monthsMap[key]) monthsMap[key] = { key, label: fmtMonth(r.year, r.month), sum: 0, count: 0 }; monthsMap[key].sum += r.compliancePct; monthsMap[key].count += 1; }));
    return Object.values(monthsMap).sort((a, b) => a.key.localeCompare(b.key)).map((m) => ({ label: m.label, cumprimento: Math.round(m.sum / m.count) }));
  }, [contract]);

  if (contract.lifecycleStatus === LIFECYCLE_AGUARDANDO_PREENCHIMENTO) {
    if (contract.owner === currentUser.fullName) {
      return <ContractFillForm contract={contract} currentUser={currentUser} onBack={onBack} onPublish={publishContract} />;
    }
    return (
      <div>
        <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.textMuted, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 14 }}><ArrowLeft size={15} /> Voltar</button>
        <Card style={{ padding: "18px 22px" }}>
          <div style={{ marginBottom: 8 }}><StatusBadge status={LIFECYCLE_AGUARDANDO_PREENCHIMENTO} /></div>
          <h1 className="font-heading" style={{ fontSize: 19, fontWeight: 800, color: T.text, margin: "0 0 8px" }}>{contract.name}</h1>
          <p style={{ fontSize: 13.5, color: T.textMuted, margin: 0 }}>Solicitação aprovada — aguardando {contract.owner} preencher o documento completo do contrato.</p>
        </Card>
      </div>
    );
  }

  const status = contract.status;
  const avgLast = contract.slas.length ? Math.round(contract.slas.reduce((s, sla) => s + (sla.monthlyResults.slice(-1)[0]?.compliancePct ?? 0), 0) / contract.slas.length) : 0;
  const relatedAlerts = contractAlerts.filter((a) => a.contractId === contract.id);

  const addSLA = (sla) => { onAddSla(contract.id, { name: sla.name, type: sla.type, target: sla.target, unit: sla.unit }); setShowAddSla(false); };
  const addResult = (slaId, result) => { onAddResult(slaId, { year: result.year, month: result.month, total: result.total, within_target: result.withinTarget }); setShowAddResult(null); };
  const addNC = (nc) => { onAddNc(contract.id, { date: nc.date, description: nc.description, severity: nc.severity }); setShowAddNC(false); };
  const registerAck = (profile) => { onAck(contract.id, profile); };

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.textMuted, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 14 }}><ArrowLeft size={15} /> Voltar</button>

      <Card style={{ padding: "20px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6, flexWrap: "wrap" }}><StatusBadge status={status} /><CriticalityBadge level={contract.criticality} /><span style={{ fontSize: 11.5, color: T.textMuted, background: "#F1F3F6", padding: "2px 9px", borderRadius: 6, fontWeight: 600 }}>{contract.lifecycleStatus} · v{contract.version}</span></div>
            <h1 className="font-heading" style={{ fontSize: 20, fontWeight: 800, color: T.text, margin: "0 0 6px" }}>{contract.name}</h1>
            <p style={{ color: T.textMuted, fontSize: 13.5, margin: "0 0 10px", maxWidth: 620 }}>{contract.objective}</p>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 12.5, color: T.textMuted }}><span><Building2 size={13} style={{ verticalAlign: -2, marginRight: 4 }} />{contract.client} → {contract.supplier}</span><span>Responsável: <strong style={{ color: T.text }}>{contract.owner}</strong></span><span>Setores: {contract.involvedSectors.join(", ") || "—"}</span></div>
          </div>
          <div style={{ textAlign: "center", border: `1px solid ${T.border}`, borderRadius: 10, padding: "14px 22px", minWidth: 130 }}><div style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, marginBottom: 4, letterSpacing: 0.3 }}>CUMPRIMENTO MÉDIO</div><div className="font-heading" style={{ fontSize: 30, fontWeight: 800, color: T.primary }}>{avgLast}%</div></div>
        </div>
      </Card>

      {relatedAlerts.length > 0 && (
        <Card style={{ padding: "14px 18px", marginBottom: 18, borderLeft: `3px solid ${T.bad}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}><AlertTriangle size={16} color={T.bad} /><span className="font-heading" style={{ fontWeight: 700, fontSize: 13.5, color: T.text }}>Alertas de SLA deste contrato</span></div>
          {relatedAlerts.map((a) => <button key={a.id} onClick={() => goToAlert(a.id)} style={{ width: "100%", textAlign: "left", background: "#fff", border: `1px solid ${T.border}`, borderRadius: 9, cursor: "pointer", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", marginTop: 6 }}><span style={{ flex: 1, fontSize: 12.5, color: T.text }}>{a.slaName} · {a.period}</span><StatusBadge status={a.status} /><ChevronRight size={14} color={T.textMuted} /></button>)}
        </Card>
      )}

      {contract.documentCode && (
        <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}><FileCheck2 size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Documento do contrato</h3></div>
            <span style={{ fontSize: 11.5, color: T.textMuted, fontFamily: "monospace" }}>{contract.documentCode}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16, fontSize: 12.5 }}>
            <div><div style={{ color: T.textMuted, fontWeight: 600, marginBottom: 2 }}>Parte 1</div><div style={{ color: T.text }}>{contract.part1Name}{contract.part1Location ? ` · ${contract.part1Location}` : ""}</div></div>
            <div><div style={{ color: T.textMuted, fontWeight: 600, marginBottom: 2 }}>Parte 2</div><div style={{ color: T.text }}>{contract.part2Name}</div></div>
            {contract.meetingDate && <div><div style={{ color: T.textMuted, fontWeight: 600, marginBottom: 2 }}>Data da reunião</div><div style={{ color: T.text }}>{fmtDate(contract.meetingDate)}</div></div>}
            {contract.revisionDate && <div><div style={{ color: T.textMuted, fontWeight: 600, marginBottom: 2 }}>Revisão prevista</div><div style={{ color: T.text }}>{fmtDate(contract.revisionDate)}</div></div>}
          </div>

          {contract.responsibles?.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: T.text, marginBottom: 8 }}>Responsáveis por setor</div>
              {contract.responsibles.map((r, i) => (
                <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", borderBottom: i < contract.responsibles.length - 1 ? `1px solid ${T.border}` : "none", fontSize: 12.5 }}>
                  <span style={{ color: T.textMuted, minWidth: 130 }}>{r.sector}</span><span style={{ color: T.text, fontWeight: 600 }}>{r.personName}</span><span style={{ color: T.textMuted }}>{r.roleTitle}</span>
                </div>
              ))}
            </div>
          )}

          {(contract.party1Responsibilities?.length > 0 || contract.party2Responsibilities?.length > 0) && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              {[["party1Responsibilities", contract.part1Name], ["party2Responsibilities", contract.part2Name]].map(([key, label]) => (
                contract[key]?.length > 0 && (
                  <div key={key}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: T.text, marginBottom: 8 }}>Responsabilidades — {label}</div>
                    {contract[key].map((r, i) => (
                      <div key={i} style={{ fontSize: 12, color: T.text, marginBottom: 8 }}>
                        <div>{r.description}</div>
                        {r.managementTool && <div style={{ color: T.textMuted, fontSize: 11 }}>Gerenciamento: {r.managementTool}</div>}
                      </div>
                    ))}
                  </div>
                )
              ))}
            </div>
          )}

          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: T.text, marginBottom: 8 }}>Acordo entre as partes</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{AGREEMENT_CRITERIA.map((c) => <span key={c} style={{ fontSize: 11.5, color: T.textMuted, border: `1px solid ${T.border}`, borderRadius: 999, padding: "3px 10px" }}>{c}</span>)}</div>
          </div>
        </Card>
      )}

      {chartData.length > 1 && (
        <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}><TrendingUp size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Evolução do cumprimento (6 meses)</h3></div>
          <ComplianceLineChart data={chartData} />
        </Card>
      )}

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}><ListChecks size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>SLAs e entregas</h3></div>
          <GhostButton onClick={() => setShowAddSla(true)} style={{ padding: "6px 12px", fontSize: 12.5 }}><Plus size={14} /> Novo SLA</GhostButton>
        </div>
        {contract.slas.length === 0 ? <EmptyState icon={ListChecks} title="Nenhum SLA cadastrado" body="Adicione um SLA para começar a acompanhar o cumprimento deste contrato." /> : contract.slas.map((sla) => {
          const slaStatus = sla.status;
          return (
            <div key={sla.id} style={{ border: `1px solid ${T.border}`, borderRadius: 11, padding: "13px 15px", marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div><div style={{ fontWeight: 700, fontSize: 13.5, color: T.text }}>{sla.name}</div><div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>Meta: {sla.target}{sla.unit ? ` · ${sla.unit}` : ""}</div></div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}><StatusBadge status={slaStatus} /><GhostButton onClick={() => setShowAddResult(sla.id)} style={{ padding: "6px 11px", fontSize: 12 }}><Plus size={13} /> Resultado</GhostButton></div>
              </div>
              {sla.monthlyResults.length > 0 && (
                <div style={{ marginTop: 10, overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead><tr>{["Período", "Total", "Dentro da meta", "Cumprimento"].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: T.textMuted, fontWeight: 700, fontSize: 10.5, textTransform: "uppercase", borderBottom: `1px solid ${T.border}` }}>{h}</th>)}</tr></thead>
                    <tbody>{sla.monthlyResults.slice().reverse().map((r, i) => <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}><td style={{ padding: "6px 8px" }}>{fmtMonth(r.year, r.month)}</td><td style={{ padding: "6px 8px" }}>{r.total}</td><td style={{ padding: "6px 8px" }}>{r.withinTarget}</td><td style={{ padding: "6px 8px", width: 130 }}><ComplianceIndicator pct={r.compliancePct} /></td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </Card>

      <Card style={{ padding: "18px 22px", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}><ShieldAlert size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Não conformidades</h3></div>
          <GhostButton onClick={() => setShowAddNC(true)} style={{ padding: "6px 12px", fontSize: 12.5 }}><Plus size={14} /> Registrar NC</GhostButton>
        </div>
        {contract.nonConformities.length === 0 ? <EmptyState icon={ShieldAlert} title="Nenhuma não conformidade" body="Este contrato não possui não conformidades registradas até o momento." /> : contract.nonConformities.map((nc, i) => (
          <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: i < contract.nonConformities.length - 1 ? `1px solid ${T.border}` : "none" }}><div style={{ minWidth: 78, fontSize: 12, color: T.textMuted, paddingTop: 1 }}>{fmtDate(nc.date)}</div><div style={{ flex: 1, fontSize: 13, color: T.text }}>{nc.description}</div><CriticalityBadge level={nc.severity} /></div>
        ))}
      </Card>

      <AcknowledgmentSection contract={contract} currentUser={currentUser} onAck={registerAck} />

      <Card style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}><HistoryIcon size={16} color={T.primary} /><h3 className="font-heading" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: T.text }}>Histórico do contrato</h3></div>
        {contract.history.length === 0 ? <EmptyState icon={HistoryIcon} title="Sem histórico" body="Ainda não há eventos registrados para este contrato." /> : (
          <div>{contract.history.map((h, i) => <div key={i} style={{ display: "flex", gap: 12, padding: "9px 0", borderBottom: i < contract.history.length - 1 ? `1px solid ${T.border}` : "none" }}><div style={{ minWidth: 78, fontSize: 12, color: T.textMuted, paddingTop: 1 }}>{fmtDate(h.date)}</div><div style={{ flex: 1 }}><span style={{ fontSize: 11.5, fontWeight: 700, color: T.textMuted, marginRight: 8 }}>{h.type}</span><span style={{ fontSize: 13, color: T.text }}>{h.description}</span></div><div style={{ fontSize: 12, color: T.textMuted, whiteSpace: "nowrap" }}>{h.user}</div></div>)}</div>
        )}
      </Card>

      {showAddSla && <AddSLAModal onClose={() => setShowAddSla(false)} onAdd={addSLA} />}
      {showAddResult && <AddResultModal onClose={() => setShowAddResult(null)} onAdd={(r) => addResult(showAddResult, r)} />}
      {showAddNC && <AddNCModal onClose={() => setShowAddNC(false)} onAdd={addNC} />}
    </div>
  );
}

export function AddSLAModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ name: "", target: "90", unit: "", type: "Percentual" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = () => { if (!form.name.trim() || !form.target) { setError("Informe o nome e a meta do SLA."); return; } onAdd({ id: "s" + Date.now(), name: form.name.trim(), type: form.type, target: Number(form.target), unit: form.unit.trim(), monthlyResults: [] }); };
  return (
    <Modal title="Novo SLA" onClose={onClose}>
      <Field label="Nome do SLA"><input style={inputStyle} value={form.name} onChange={set("name")} placeholder="Ex.: Tempo de Resposta a Chamados" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Tipo"><select style={inputStyle} value={form.type} onChange={set("type")}><option>Percentual</option><option>Tempo</option></select></Field><Field label="Meta (%)"><input type="number" style={inputStyle} value={form.target} onChange={set("target")} /></Field></div>
      <Field label="Unidade (descrição da meta)"><input style={inputStyle} value={form.unit} onChange={set("unit")} placeholder="Ex.: % dentro de 4h" /></Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Adicionar SLA</PrimaryButton></div>
    </Modal>
  );
}
export function AddResultModal({ onClose, onAdd }) {
  const now = new Date();
  const [form, setForm] = useState({ year: String(now.getFullYear()), month: String(now.getMonth() + 1), total: "40", withinTarget: "36" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const totalNum = Number(form.total), withinNum = Number(form.withinTarget);
  const livePct = totalNum > 0 ? Math.round((withinNum / totalNum) * 1000) / 10 : null;
  const submit = () => { const total = Number(form.total), within = Number(form.withinTarget); if (!total || within > total || within < 0) { setError("Verifique os valores de total e dentro da meta."); return; } onAdd({ year: Number(form.year), month: Number(form.month), total, withinTarget: within, compliancePct: Math.round((within / total) * 100) }); };
  return (
    <Modal title="Registrar resultado mensal" onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Ano"><input type="number" style={inputStyle} value={form.year} onChange={set("year")} /></Field><Field label="Mês (1-12)"><input type="number" min="1" max="12" style={inputStyle} value={form.month} onChange={set("month")} /></Field></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Total de casos"><input type="number" style={inputStyle} value={form.total} onChange={set("total")} /></Field><Field label="Dentro da meta"><input type="number" style={inputStyle} value={form.withinTarget} onChange={set("withinTarget")} /></Field></div>
      <div style={{ background: T.bg, borderRadius: 10, padding: "14px 16px", textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 11.5, color: T.textMuted, fontWeight: 600, marginBottom: 4 }}>Cumprimento calculado</div>
        <div className="font-heading" style={{ fontSize: 26, fontWeight: 800, color: livePct == null ? T.textMuted : livePct >= 91 ? T.good : livePct >= 80 ? T.warn : T.bad }}>
          {livePct == null ? "—" : `${livePct}%`}
        </div>
      </div>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Salvar resultado</PrimaryButton></div>
    </Modal>
  );
}
export function AddNCModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ date: todayISO(), description: "", severity: "Média" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = () => { if (!form.description.trim()) { setError("Descreva a não conformidade."); return; } onAdd({ date: form.date, description: form.description.trim(), severity: form.severity }); };
  return (
    <Modal title="Registrar não conformidade" onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Data"><input type="date" style={inputStyle} value={form.date} onChange={set("date")} /></Field><Field label="Severidade"><select style={inputStyle} value={form.severity} onChange={set("severity")}><option>Alta</option><option>Média</option><option>Baixa</option></select></Field></div>
      <Field label="Descrição"><textarea style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} value={form.description} onChange={set("description")} placeholder="Descreva o que ocorreu" /></Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Registrar</PrimaryButton></div>
    </Modal>
  );
}
