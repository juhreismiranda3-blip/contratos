/* Página Contratos (Qualidade/Admin) + modais de novo contrato e solicitação. */
import React, { useState } from "react";
import { Plus, Search } from "lucide-react";
import { T } from "../lib/tokens";
import { enrichContracts, sortEnriched } from "../lib/analytics";
import { Card, Modal, Field, PrimaryButton, GhostButton, inputStyle } from "../components/primitives";
import { ContractsTable, SortSelect } from "../components/tables";

export function ContractsPage({ contracts, alerts, users, goToContract, onCreate }) {
  const [q, setQ] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [sortBy, setSortBy] = useState("critico");
  const enriched = enrichContracts(contracts, alerts);
  const filtered = sortEnriched(enriched.filter((c) => { const term = q.toLowerCase(); return !term || c.name.toLowerCase().includes(term) || c.client.toLowerCase().includes(term) || c.supplier.toLowerCase().includes(term) || c.involvedSectors.some((s) => s.toLowerCase().includes(term)); }), sortBy);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div><h1 className="font-heading" style={{ fontSize: 21, fontWeight: 800, color: T.text, margin: "0 0 3px" }}>Contratos</h1><p style={{ color: T.textMuted, fontSize: 13.5, margin: 0 }}>{contracts.length} contratos cadastrados.</p></div>
        <PrimaryButton onClick={() => setShowNew(true)}><Plus size={16} /> Novo contrato</PrimaryButton>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ position: "relative", maxWidth: 380, flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.textMuted }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, setor ou assunto..." style={{ ...inputStyle, paddingLeft: 34 }} />
        </div>
        <SortSelect value={sortBy} onChange={setSortBy} />
      </div>
      <Card style={{ overflow: "hidden" }}><ContractsTable contracts={filtered} onOpen={goToContract} /></Card>
      {showNew && <NewContractModal users={users} onClose={() => setShowNew(false)} onCreate={(c) => { onCreate(c); setShowNew(false); }} />}
    </div>
  );
}

export function NewContractModal({ users = [], onClose, onCreate }) {
  const candidates = users.filter((u) => u.status === "Ativo");
  const [form, setForm] = useState({ name: "", client: "", supplier: "", criticality: "Média", objective: "", ownerId: candidates[0]?.id || "", involvedSectors: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = () => {
    if (!form.name.trim() || !form.client.trim() || !form.supplier.trim() || !form.ownerId) { setError("Preencha nome, cliente, fornecedor e responsável."); return; }
    onCreate({
      name: form.name.trim(), client: form.client.trim(), supplier: form.supplier.trim(), criticality: form.criticality,
      objective: form.objective.trim(), owner_id: form.ownerId,
      involved_sectors: form.involvedSectors.split(",").map((s) => s.trim()).filter(Boolean),
    });
  };
  return (
    <Modal title="Novo contrato" onClose={onClose}>
      <Field label="Nome do contrato"><input style={inputStyle} value={form.name} onChange={set("name")} placeholder="Ex.: Suprimento de Materiais Médico-Hospitalares" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Setor cliente"><input style={inputStyle} value={form.client} onChange={set("client")} placeholder="Ex.: Farmácia Central" /></Field><Field label="Fornecedor"><input style={inputStyle} value={form.supplier} onChange={set("supplier")} placeholder="Ex.: Fornecedor Ltda" /></Field></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Criticidade"><select style={inputStyle} value={form.criticality} onChange={set("criticality")}><option>Alta</option><option>Média</option><option>Baixa</option></select></Field><Field label="Responsável"><select style={inputStyle} value={form.ownerId} onChange={set("ownerId")}>{candidates.map((u) => <option key={u.id} value={u.id}>{u.fullName} · {u.setorPrincipal}</option>)}</select></Field></div>
      <Field label="Setores envolvidos (separados por vírgula)"><input style={inputStyle} value={form.involvedSectors} onChange={set("involvedSectors")} placeholder="Ex.: Farmácia, Almoxarifado" /></Field>
      <Field label="Objetivo"><textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={form.objective} onChange={set("objective")} placeholder="Descreva o objetivo do contrato" /></Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Criar contrato</PrimaryButton></div>
    </Modal>
  );
}

/** Formulário do gestor para solicitar um novo contrato intersetorial — vai para concordância da outra área e depois para a Qualidade. */
export function RequestContractModal({ currentUser, users, onClose, onCreate }) {
  const candidates = users.filter((u) => u.status === "Ativo" && u.id !== currentUser.id);
  const [form, setForm] = useState({ name: "", objective: "", criticality: "Média", supplier: "", otherAreaUserId: candidates[0]?.id || "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const otherUser = candidates.find((u) => u.id === form.otherAreaUserId);
  const submit = () => {
    if (!form.name.trim() || !form.supplier.trim() || !otherUser) { setError("Preencha nome, fornecedor e selecione a outra área envolvida."); return; }
    onCreate({
      name: form.name.trim(), objective: form.objective.trim(), criticality: form.criticality,
      supplier: form.supplier.trim(), other_area_user_id: otherUser.id,
    });
  };
  return (
    <Modal title="Solicitar novo contrato intersetorial" onClose={onClose}>
      <p style={{ fontSize: 12.5, color: T.textMuted, margin: "0 0 16px" }}>A outra área precisa concordar antes de seguir para aprovação da Qualidade — só depois disso o contrato é publicado.</p>
      <Field label="Nome do contrato"><input style={inputStyle} value={form.name} onChange={set("name")} placeholder="Ex.: Fornecimento de Gases Medicinais" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Criticidade"><select style={inputStyle} value={form.criticality} onChange={set("criticality")}><option>Alta</option><option>Média</option><option>Baixa</option></select></Field>
        <Field label="Fornecedor"><input style={inputStyle} value={form.supplier} onChange={set("supplier")} placeholder="Ex.: Fornecedor Ltda" /></Field>
      </div>
      <Field label="Outra área envolvida — precisa concordar">
        <select style={inputStyle} value={form.otherAreaUserId} onChange={set("otherAreaUserId")}>
          {candidates.map((u) => <option key={u.id} value={u.id}>{u.fullName} · {u.setorPrincipal}</option>)}
        </select>
      </Field>
      <Field label="Objetivo"><textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={form.objective} onChange={set("objective")} placeholder="Descreva o objetivo do contrato" /></Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Enviar solicitação</PrimaryButton></div>
    </Modal>
  );
}
