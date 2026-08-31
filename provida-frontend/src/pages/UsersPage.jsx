/* Usuários (Gestão da Qualidade / Administrador). */
import React, { useState } from "react";
import { Plus, Mail, KeyRound, Ban, CheckCircle, CheckCircle2, X, Eye } from "lucide-react";
import { T } from "../lib/tokens";
import { initialsOf, generatePassword } from "../lib/format";
import { Card, Modal, Field, PrimaryButton, GhostButton, DangerButton, StatusBadge, inputStyle } from "../components/primitives";

/** Converte o usuário camelCase do form para o patch snake_case do backend (UserUpdate). */
function toPatch(u) {
  return {
    full_name: u.fullName, role_title: u.roleTitle, setor_principal: u.setorPrincipal,
    access_profile: u.accessProfile, science_sectors: u.scienceSectors, receives_ack: u.receivesAck, status: u.status,
  };
}
/** Converte para o payload de criação (UserCreate). */
function toCreate(u) {
  return {
    full_name: u.fullName, email: u.email, password: u.password, area: u.area || "",
    role_title: u.roleTitle, access_profile: u.accessProfile, setor_principal: u.setorPrincipal,
    science_sectors: u.scienceSectors, receives_ack: u.receivesAck,
  };
}

export function UsersPage({ users, onUpdate, onCreate, onReset, showToast }) {
  const [editing, setEditing] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const emptyUser = { id: null, fullName: "", email: "", area: "", roleTitle: "", status: "Ativo", accessProfile: "Usuário comum", setorPrincipal: "", scienceSectors: [], receivesAck: false };
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div><h1 className="font-heading" style={{ fontSize: 21, fontWeight: 800, color: T.text, margin: "0 0 3px" }}>Usuários</h1><p style={{ color: T.textMuted, fontSize: 13.5, margin: 0 }}>{users.length} usuários cadastrados no sistema.</p></div>
        <PrimaryButton onClick={() => setShowNew(true)}><Plus size={16} /> Novo usuário</PrimaryButton>
      </div>
      <Card style={{ overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ background: "#FAFBFD" }}>{["Usuário", "Setor principal", "Ciência por setor", "Recebe ciência", "Perfil", "Status", "Ações"].map((h) => <th key={h} style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, color: T.textMuted, fontWeight: 700, letterSpacing: 0.3, textTransform: "uppercase", borderBottom: `1px solid ${T.border}` }}>{h}</th>)}</tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ padding: "12px 16px" }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><div style={{ width: 30, height: 30, borderRadius: 999, background: T.primaryLight, color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>{initialsOf(u.fullName)}</div><div><div style={{ fontWeight: 600, color: T.text }}>{u.fullName}</div><div style={{ fontSize: 11.5, color: T.textMuted }}>{u.email} · {u.roleTitle}</div></div></div></td>
                  <td style={{ padding: "12px 16px", color: T.textMuted, fontSize: 12.5 }}>{u.setorPrincipal}</td>
                  <td style={{ padding: "12px 16px", color: T.textMuted, fontSize: 12.5 }}>{u.scienceSectors.length ? u.scienceSectors.join(", ") : "—"}</td>
                  <td style={{ padding: "12px 16px" }}>{u.receivesAck ? <CheckCircle2 size={16} color={T.good} /> : <X size={16} color={T.textMuted} />}</td>
                  <td style={{ padding: "12px 16px", fontSize: 12.5, color: T.textMuted }}>{u.accessProfile}</td>
                  <td style={{ padding: "12px 16px" }}><StatusBadge status={u.status} /></td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <GhostButton onClick={() => setEditing(u)} style={{ padding: "5px 9px", fontSize: 11.5 }}>Editar</GhostButton>
                      <GhostButton onClick={() => showToast(`Acesso enviado para ${u.email}`)} style={{ padding: "5px 9px", fontSize: 11.5 }}><Mail size={12} /></GhostButton>
                      <GhostButton onClick={() => setResetting(u)} style={{ padding: "5px 9px", fontSize: 11.5 }}><KeyRound size={12} /></GhostButton>
                      {u.status === "Ativo" ? <DangerButton onClick={() => { onUpdate(u.id, { status: "Inativo" }); showToast(`${u.fullName} inativado`); }} style={{ padding: "5px 9px", fontSize: 11.5 }}><Ban size={12} /></DangerButton> : <GhostButton onClick={() => { onUpdate(u.id, { status: "Ativo" }); showToast(`${u.fullName} ativado`); }} style={{ padding: "5px 9px", fontSize: 11.5 }}><CheckCircle size={12} /></GhostButton>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {editing && <EditUserModal user={editing} onClose={() => setEditing(null)} onSave={(u) => { onUpdate(editing.id, toPatch(u)); setEditing(null); showToast("Usuário atualizado"); }} />}
      {showNew && <EditUserModal user={emptyUser} isNew onClose={() => setShowNew(false)} onSave={(u) => { onCreate(toCreate(u)); setShowNew(false); showToast("Usuário cadastrado"); }} />}
      {resetting && <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} onSave={(pw) => { onReset(resetting.id, pw); setResetting(null); showToast(`Senha redefinida para ${resetting.fullName}`); }} />}
    </div>
  );
}
export function EditUserModal({ user, onClose, onSave, isNew }) {
  const [form, setForm] = useState({ ...user, scienceSectors: user.scienceSectors.join(", "), password: "" });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = () => {
    if (!form.fullName.trim() || !form.email.trim()) { setError("Preencha nome completo e e-mail."); return; }
    if (isNew && form.password.trim().length < 6) { setError("A senha precisa ter pelo menos 6 caracteres."); return; }
    onSave({ ...form, fullName: form.fullName.trim(), email: form.email.trim(), scienceSectors: form.scienceSectors.split(",").map((s) => s.trim()).filter(Boolean) });
  };
  return (
    <Modal title={isNew ? "Novo usuário" : "Editar usuário"} onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Nome completo"><input style={inputStyle} value={form.fullName} onChange={set("fullName")} placeholder="Nome e sobrenome" /></Field><Field label="E-mail"><input style={inputStyle} value={form.email} onChange={set("email")} placeholder="nome@provida.com.br" /></Field></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><Field label="Cargo"><input style={inputStyle} value={form.roleTitle} onChange={set("roleTitle")} /></Field><Field label="Setor principal"><input style={inputStyle} value={form.setorPrincipal} onChange={set("setorPrincipal")} /></Field></div>
      <Field label="Perfil de acesso"><select style={inputStyle} value={form.accessProfile} onChange={set("accessProfile")}><option>Administrador</option><option>Gestão da Qualidade</option><option>Usuário comum</option></select></Field>
      {isNew && (
        <Field label="Senha de acesso">
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ position: "relative", flex: 1 }}>
              <input style={{ ...inputStyle, paddingRight: 34 }} type={showPw ? "text" : "password"} value={form.password} onChange={set("password")} placeholder="Mínimo 6 caracteres" />
              <button type="button" onClick={() => setShowPw((s) => !s)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.textMuted, display: "flex" }}><Eye size={15} /></button>
            </div>
            <GhostButton onClick={() => setForm((f) => ({ ...f, password: generatePassword() }))} style={{ padding: "9px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}>Gerar senha</GhostButton>
          </div>
        </Field>
      )}
      <Field label="Setores pelos quais é responsável pela ciência"><input style={inputStyle} value={form.scienceSectors} onChange={set("scienceSectors")} placeholder="Separe por vírgula" /></Field>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, marginBottom: 16 }}><input type="checkbox" checked={form.receivesAck} onChange={(e) => setForm((f) => ({ ...f, receivesAck: e.target.checked }))} />Recebe solicitações de ciência</label>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>{isNew ? "Cadastrar usuário" : "Salvar"}</PrimaryButton></div>
    </Modal>
  );
}
export function ResetPasswordModal({ user, onClose, onSave }) {
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const submit = () => { if (password.trim().length < 6) { setError("A senha precisa ter pelo menos 6 caracteres."); return; } onSave(password.trim()); };
  return (
    <Modal title={`Redefinir senha de ${user.fullName}`} onClose={onClose}>
      <Field label="Nova senha">
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <input style={{ ...inputStyle, paddingRight: 34 }} type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" />
            <button type="button" onClick={() => setShowPw((s) => !s)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.textMuted, display: "flex" }}><Eye size={15} /></button>
          </div>
          <GhostButton onClick={() => setPassword(generatePassword())} style={{ padding: "9px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}>Gerar senha</GhostButton>
        </div>
      </Field>
      {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><GhostButton onClick={onClose}>Cancelar</GhostButton><PrimaryButton onClick={submit}>Redefinir</PrimaryButton></div>
    </Modal>
  );
}
