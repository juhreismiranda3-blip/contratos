/* Página Contratos (Qualidade/Admin) + modais de novo contrato e solicitação. */
import React, { useState } from "react";
import { Plus, Search, RotateCcw, ShieldCheck, FileSpreadsheet } from "lucide-react";
import { T } from "../lib/tokens";
import { enrichContracts, sortEnriched } from "../lib/analytics";
import { Card, Modal, Field, PrimaryButton, GhostButton, inputStyle, ChipMultiSelect } from "../components/primitives";
import { ContractsTable, SortSelect } from "../components/tables";

export function ContractsPage({ contracts, alerts, users, currentUser, goToContract, onCreate, onExport }) {
  const [q, setQ] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [sortBy, setSortBy] = useState("critico");
  const enriched = enrichContracts(contracts, alerts);
  const filtered = sortEnriched(enriched.filter((c) => { const term = q.toLowerCase(); return !term || c.name.toLowerCase().includes(term) || c.client.toLowerCase().includes(term) || c.supplier.toLowerCase().includes(term) || c.involvedSectors.some((s) => s.toLowerCase().includes(term)); }), sortBy);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div><h1 className="font-heading" style={{ fontSize: 21, fontWeight: 800, color: T.text, margin: "0 0 3px" }}>Contratos</h1><p style={{ color: T.textMuted, fontSize: 13.5, margin: 0 }}>{contracts.length} contratos cadastrados.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {onExport && <GhostButton onClick={onExport}><FileSpreadsheet size={16} /> Exportar para Excel</GhostButton>}
          <PrimaryButton onClick={() => setShowNew(true)}><Plus size={16} /> Novo contrato</PrimaryButton>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ position: "relative", maxWidth: 380, flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.textMuted }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, setor ou assunto..." style={{ ...inputStyle, paddingLeft: 34 }} />
        </div>
        <SortSelect value={sortBy} onChange={setSortBy} />
      </div>
      <Card style={{ overflow: "hidden" }}><ContractsTable contracts={filtered} onOpen={goToContract} /></Card>
      {showNew && <NewContractModal users={users} currentUser={currentUser} onClose={() => setShowNew(false)} onCreate={(c) => { onCreate(c); setShowNew(false); }} />}
    </div>
  );
}

/** Elaboração direta de um contrato intersetorial (atalho da Qualidade).
    Vários setores cliente e fornecedor; a Qualidade entra automaticamente pelo perfil. */
export function NewContractModal({ users = [], currentUser, onClose, onCreate }) {
  const candidates = users.filter((u) => u.status === "Ativo");
  // Setores conhecidos = setor principal de cada pessoa ativa (lista única, ordenada).
  const sectorOptions = [...new Set(candidates.map((u) => u.setorPrincipal).filter(Boolean))].sort()
    .map((s) => ({ value: s, label: s }));
  const peopleOptions = candidates.map((u) => ({ value: u.id, label: `${u.fullName} · ${u.setorPrincipal}` }));

  const [form, setForm] = useState({
    name: "", criticality: "Média", status: "Rascunho", objective: "",
    ownerId: candidates[0]?.id || "", clientSectors: [], supplierSectors: [],
    scienceClientIds: [], scienceSupplierIds: [],
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setVal = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  /** Preenche os responsáveis pela ciência com as pessoas dos setores escolhidos. */
  const fillFromSectors = () => setForm((f) => ({
    ...f,
    scienceClientIds: candidates.filter((u) => f.clientSectors.includes(u.setorPrincipal)).map((u) => u.id),
    scienceSupplierIds: candidates.filter((u) => f.supplierSectors.includes(u.setorPrincipal)).map((u) => u.id),
  }));

  const submit = () => {
    if (!form.name.trim()) { setError("Informe o nome do contrato."); return; }
    if (!form.clientSectors.length) { setError("Selecione ao menos um setor cliente."); return; }
    if (!form.ownerId) { setError("Selecione o dono do contrato."); return; }
    onCreate({
      name: form.name.trim(), criticality: form.criticality, status: form.status,
      objective: form.objective.trim(), owner_id: form.ownerId,
      client_sectors: form.clientSectors, supplier_sectors: form.supplierSectors,
      science_client_ids: form.scienceClientIds, science_supplier_ids: form.scienceSupplierIds,
    });
  };

  const qualityLabel = currentUser ? `${currentUser.fullName} · Gestão da Qualidade` : "Gestão da Qualidade";

  return (
    <Modal title="Novo Contrato" onClose={onClose} width={560}>
      <Field label="1. Nome do Contrato"><input style={inputStyle} value={form.name} onChange={set("name")} placeholder="Ex.: Suprimento de Materiais Médico-Hospitalares" /></Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="2. Setores Cliente"><ChipMultiSelect options={sectorOptions} value={form.clientSectors} onChange={setVal("clientSectors")} placeholder="Adicionar setor cliente…" /></Field>
        <Field label="2. Setores Fornecedor"><ChipMultiSelect options={sectorOptions} value={form.supplierSectors} onChange={setVal("supplierSectors")} placeholder="Adicionar setor fornecedor…" /></Field>
      </div>

      <Field label="3. Dono do Contrato *">
        <select style={inputStyle} value={form.ownerId} onChange={set("ownerId")}>
          <option value="">Não definido</option>
          {candidates.map((u) => <option key={u.id} value={u.id}>{u.fullName} · {u.setorPrincipal}</option>)}
        </select>
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="4. Criticidade"><select style={inputStyle} value={form.criticality} onChange={set("criticality")}><option>Alta</option><option>Média</option><option>Baixa</option></select></Field>
        <Field label="4. Status do Contrato"><select style={inputStyle} value={form.status} onChange={set("status")}><option>Rascunho</option><option>Vigente</option></select></Field>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13.5, fontWeight: 700, color: T.text }}>5. Responsáveis pela Ciência</span>
        <GhostButton onClick={fillFromSectors} style={{ padding: "6px 11px", fontSize: 12 }}><RotateCcw size={13} /> Atualizar conforme setores</GhostButton>
      </div>
      <Field label="Clientes"><ChipMultiSelect options={peopleOptions} value={form.scienceClientIds} onChange={setVal("scienceClientIds")} placeholder="Adicionar cliente…" /></Field>
      <Field label="Fornecedor"><ChipMultiSelect options={peopleOptions} value={form.scienceSupplierIds} onChange={setVal("scienceSupplierIds")} placeholder="Adicionar fornecedor…" /></Field>
      <Field label="Qualidade">
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 11px", borderRadius: 9, border: `1px dashed ${T.border}`, background: T.primaryLight, fontSize: 12.5, color: T.primary, fontWeight: 600 }}>
          <ShieldCheck size={15} /> {qualityLabel} <span style={{ color: T.textMuted, fontWeight: 500 }}>· definido automaticamente pelo perfil</span>
        </div>
      </Field>

      <Field label="6. Objetivo (opcional)"><textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={form.objective} onChange={set("objective")} placeholder="Descreva o objetivo do contrato" /></Field>

      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Criar</PrimaryButton></div>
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
