/* Barra lateral de navegação. */
import React from "react";
import { LayoutDashboard, FileText, Briefcase, Users as UsersIcon, Lock, LogOut } from "lucide-react";
import { T, LOGO_DATA_URI } from "../lib/tokens";
import { initialsOf } from "../lib/format";

export function Sidebar({ view, setView, mobileOpen, setMobileOpen, alertCount, currentUser, isManager, onLogout }) {
  const items = isManager
    ? [{ key: "my-contracts", label: "Meus Contratos", icon: Briefcase }]
    : [
        { key: "dashboard", label: "Painel", icon: LayoutDashboard },
        { key: "my-contracts", label: "Meus Contratos", icon: Briefcase },
        { key: "contracts", label: "Contratos", icon: FileText },
        { key: "users", label: "Usuários", icon: UsersIcon },
      ];

  return (
    <>
      {mobileOpen && <div onClick={() => setMobileOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(17,24,32,0.45)", zIndex: 40 }} />}
      <aside className="sidebar-el" style={{ width: 232, background: T.primary, borderRight: `4px solid`, borderImage: `linear-gradient(180deg, ${T.accentFrom}, ${T.accentTo}) 1`, display: "flex", flexDirection: "column", padding: "20px 14px", position: "fixed", top: 0, bottom: 0, left: 0, zIndex: 45, transform: mobileOpen ? "translateX(0)" : undefined, transition: "transform 0.2s ease" }}>
        <div style={{ padding: "0 2px 22px" }}>
          <div style={{ background: "#fff", borderRadius: 10, padding: "10px 12px", display: "inline-block" }}>
            <img src={LOGO_DATA_URI} alt="Complexo Médico Provida" style={{ width: 148, height: "auto", display: "block" }} />
          </div>
          <div className="font-heading" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.1, color: T.accentFrom, textTransform: "uppercase", marginTop: 8, paddingLeft: 2 }}>Contratos</div>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {items.map((it) => {
            const active = view === it.key;
            const Icon = it.icon;
            return (
              <button key={it.key} onClick={() => { setView(it.key); setMobileOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, border: "none", cursor: "pointer", textAlign: "left", fontSize: 13.5, fontWeight: 600, background: active ? "rgba(255,255,255,0.14)" : "transparent", color: active ? "#fff" : "rgba(255,255,255,0.72)" }}>
                <Icon size={17} />{it.label}
                {alertCount > 0 && (it.key === "dashboard" || (isManager && it.key === "my-contracts")) && <span style={{ marginLeft: "auto", background: T.bad, color: "#fff", fontSize: 10.5, fontWeight: 700, borderRadius: 999, padding: "1px 6px" }}>{alertCount}</span>}
              </button>
            );
          })}
        </nav>

        {isManager && (
          <div style={{ marginTop: 14, background: "rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 11px", display: "flex", gap: 8 }}>
            <Lock size={13} color="rgba(255,255,255,0.65)" style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 11.5, color: "rgba(255,255,255,0.65)", lineHeight: 1.4 }}>Você vê apenas os contratos em que é responsável ou onde seu setor está envolvido.</span>
          </div>
        )}

        <div style={{ marginTop: "auto", padding: "12px 10px 4px", borderTop: "1px solid rgba(255,255,255,0.14)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: 999, background: "rgba(255,255,255,0.16)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>{initialsOf(currentUser.fullName)}</div>
            <div>
              <div style={{ color: "#fff", fontSize: 12.5, fontWeight: 600 }}>{currentUser.fullName}</div>
              <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}>{currentUser.accessProfile}</div>
            </div>
          </div>
          <button onClick={onLogout} style={{ width: "100%", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.6)", fontSize: 12, fontWeight: 600, padding: "6px 2px", textAlign: "left", display: "flex", alignItems: "center", gap: 6 }}><LogOut size={13} /> Sair</button>
        </div>
      </aside>
    </>
  );
}
