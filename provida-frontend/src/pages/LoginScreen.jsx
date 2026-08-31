/* Tela de login — autenticação real via POST /auth/login. */
import React, { useState } from "react";
import { User, Monitor, Wrench, Shield, Users as UsersIcon, Heart, Mail, Lock, Eye, EyeOff, ChevronRight } from "lucide-react";
import { T, FONTS } from "../lib/tokens";

/** Contas de demonstração (semeadas com a senha "provida123"). */
const DEMO_ACCOUNTS = [
  { email: "camila.duarte@provida.com.br", fullName: "Camila Duarte", profileLabel: "Gestão da Qualidade", sector: "Gestão da Qualidade" },
  { email: "rafael.nogueira@provida.com.br", fullName: "Rafael Nogueira", profileLabel: "Gestor (Manutenção)", sector: "Manutenção" },
  { email: "diego.farias@provida.com.br", fullName: "Diego Farias", profileLabel: "Gestor (TI)", sector: "TI" },
];
function iconForAccount(a) {
  if (a.sector === "TI") return Monitor;
  if (a.sector === "Manutenção") return Wrench;
  return User;
}

/** O ambiente do artifact não carrega fotos externas hotlinkadas — ilustração própria substitui a foto do prédio, nas mesmas cores do design. */
const LOGIN_FEATURES = [
  { icon: Shield, title: "Acesso seguro", sub: "e confiável" },
  { icon: UsersIcon, title: "Informações", sub: "protegidas" },
  { icon: Heart, title: "Compromisso", sub: "com a excelência" },
];

export function BuildingIllustration() {
  return (
    <svg viewBox="0 0 500 600" preserveAspectRatio="xMidYMax slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c5240" />
          <stop offset="1" stopColor="#1a3c2a" />
        </linearGradient>
        <linearGradient id="towerGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f2e21" />
          <stop offset="1" stopColor="#1e4a35" />
        </linearGradient>
        <pattern id="winPattern" width="24" height="20" patternUnits="userSpaceOnUse">
          <rect width="16" height="12" x="4" y="4" fill="#7dc843" opacity="0.16" rx="1" />
        </pattern>
      </defs>
      <rect width="500" height="600" fill="url(#skyGrad)" />
      <rect x="60" y="230" width="120" height="370" fill="url(#towerGrad)" />
      <rect x="60" y="230" width="120" height="370" fill="url(#winPattern)" />
      <rect x="210" y="140" width="150" height="460" fill="url(#towerGrad)" />
      <rect x="210" y="140" width="150" height="460" fill="url(#winPattern)" />
      <rect x="205" y="128" width="160" height="14" fill="#7dc843" opacity="0.5" rx="2" />
      <rect x="390" y="270" width="95" height="330" fill="url(#towerGrad)" />
      <rect x="390" y="270" width="95" height="330" fill="url(#winPattern)" />
      <path d="M0,540 C120,505 300,575 500,520 L500,600 L0,600 Z" fill="#123324" />
      <path d="M0,552 C120,520 300,585 500,536" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="3" fill="none" />
      <g transform="translate(36,470)">
        <path d="M0,110 C-2,75 2,36 4,0" stroke="#123324" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M4,0 C-18,-9 -32,-4 -42,5" stroke="#5a9b3f" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M4,0 C22,-13 36,-9 47,-2" stroke="#5a9b3f" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M4,0 C0,-20 7,-27 13,-37" stroke="#7dc843" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M4,0 C-5,-18 -3,-29 -9,-38" stroke="#7dc843" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const doLogin = async (mail, pass) => {
    setError(""); setBusy(true);
    try {
      await onLogin(mail.trim(), pass);
    } catch (err) {
      setError(err?.message || "Não foi possível entrar. Verifique as credenciais.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => { e.preventDefault(); doLogin(email, password); };

  const demoAccounts = DEMO_ACCOUNTS;

  return (
    <div className="font-body" style={{ minHeight: "100vh", width: "100%", display: "flex", flexDirection: "column", fontFamily: "'Inter', sans-serif" }}>
      <style>{FONTS}{`
        * { box-sizing: border-box; }
        .login-hero { min-height: 300px; }
        .login-hero-content { padding: 40px 28px; }
        .login-panel { flex: 1; }
        @media (min-width: 860px) { .login-wrap { flex-direction: row !important; } .login-hero { width: 50%; flex: none; min-height: 100vh !important; } .login-hero-content { padding: 56px !important; } .login-panel { width: 50%; } .login-dots { display: grid !important; } }
      `}</style>

      <div className="login-wrap" style={{ display: "flex", flexDirection: "column", width: "100%", flex: 1, minHeight: "100vh" }}>
        {/* Painel esquerdo — ilustração do prédio */}
        <div className="login-hero" style={{ position: "relative", overflow: "hidden" }}>
          <BuildingIllustration />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(26,60,42,0.72) 0%, rgba(26,60,42,0.45) 50%, rgba(26,60,42,0.2) 100%)" }} />

          <div className="login-hero-content" style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", minHeight: 220 }}>
            <div>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, letterSpacing: 2, fontWeight: 700, textTransform: "uppercase", margin: "0 0 6px" }}>Complexo Médico</p>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg viewBox="0 0 28 28" width="28" height="28" fill="none">
                    <rect x="10" y="2" width="8" height="24" rx="2" fill="#7dc843" />
                    <rect x="2" y="10" width="24" height="8" rx="2" fill="#7dc843" />
                    <rect x="11" y="3" width="6" height="22" rx="1" fill="#1a3c2a" opacity="0.3" />
                    <rect x="3" y="11" width="22" height="6" rx="1" fill="#1a3c2a" opacity="0.3" />
                  </svg>
                </div>
                <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5, lineHeight: 1, color: "#fff" }}>PRO<span style={{ color: "#7dc843" }}>VIDA</span></span>
              </div>
              <div style={{ width: 40, height: 3, background: "#7dc843", borderRadius: 2, marginBottom: 22 }} />
              <p style={{ color: "#fff", fontSize: 24, fontWeight: 700, lineHeight: 1.35, margin: 0, maxWidth: 320 }}>
                Cuidar de pessoas, <span style={{ fontWeight: 400 }}>esse é o nosso propósito.</span>
              </p>
            </div>

            <div style={{ marginTop: 32, display: "flex", flexDirection: "column", gap: 18 }}>
              {LOGIN_FEATURES.map(({ icon: Icon, title, sub }) => (
                <div key={title} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 999, background: "rgba(255,255,255,0.12)", border: "1.5px solid rgba(255,255,255,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={17} color="#fff" />
                  </div>
                  <p style={{ color: "#fff", fontSize: 13.5, fontWeight: 600, lineHeight: 1.3, margin: 0 }}>{title}<br /><span style={{ fontWeight: 400, color: "rgba(255,255,255,0.8)" }}>{sub}</span></p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Painel direito — formulário de login */}
        <div className="login-panel" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24, position: "relative", background: "#f0f4f2" }}>
          <div className="login-dots" style={{ display: "none", position: "absolute", top: 32, right: 32, gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
            {Array.from({ length: 20 }).map((_, i) => <div key={i} style={{ width: 6, height: 6, borderRadius: 999, background: "#7dc843", opacity: 0.35 }} />)}
          </div>

          <div style={{ width: "100%", maxWidth: 400, borderRadius: 18, background: "#fff", boxShadow: "0 20px 50px rgba(0,0,0,0.1)", padding: "36px 30px" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
              <div style={{ width: 62, height: 62, borderRadius: 999, background: "#eef5ee", display: "flex", alignItems: "center", justifyContent: "center" }}><Lock size={26} color="#1a3c2a" /></div>
            </div>
            <h1 style={{ textAlign: "center", fontSize: 21, fontWeight: 800, color: "#1a3c2a", margin: "0 0 6px" }}>Bem-vindo(a) <span style={{ color: "#7dc843" }}>de volta!</span></h1>
            <p style={{ textAlign: "center", fontSize: 13, color: "#6b7e72", margin: "0 0 26px", lineHeight: 1.5 }}>Entre com seu e-mail institucional<br />para acessar o Provida Contratos.</p>

            <form onSubmit={submit}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1a3c2a", marginBottom: 6 }}>E-mail institucional</label>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 11, border: "1.5px solid #d4e0d8", background: "#fafcfa" }}>
                  <Mail size={15} color="#6b7e72" style={{ flexShrink: 0 }} />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@provida.com.br" autoComplete="username" style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: 13.5, color: "#1a3c2a" }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1a3c2a", marginBottom: 6 }}>Senha</label>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 11, border: "1.5px solid #d4e0d8", background: "#fafcfa" }}>
                  <Lock size={15} color="#6b7e72" style={{ flexShrink: 0 }} />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha" autoComplete="current-password" style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: 13.5, color: "#1a3c2a" }} />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexShrink: 0 }}>
                    {showPassword ? <EyeOff size={15} color="#6b7e72" /> : <Eye size={15} color="#6b7e72" />}
                  </button>
                </div>
              </div>
              {error && <div style={{ color: T.bad, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}
              <button type="submit" disabled={busy} style={{ width: "100%", padding: "13px 16px", borderRadius: 11, background: "#1a3c2a", color: "#fff", fontWeight: 700, fontSize: 13.5, border: "none", cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? "Entrando..." : "Entrar"}</button>
            </form>

            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "22px 0 14px" }}>
              <div style={{ flex: 1, height: 1, background: "#e2e9e4" }} /><span style={{ fontSize: 11, color: "#6b7e72", fontWeight: 600 }}>ou</span><div style={{ flex: 1, height: 1, background: "#e2e9e4" }} />
            </div>
            <div style={{ textAlign: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#1a3c2a", letterSpacing: 0.6 }}>CONTAS DE DEMONSTRAÇÃO</div>
              <div style={{ fontSize: 11.5, color: "#6b7e72" }}>Senha: "provida123"</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {demoAccounts.map((u) => {
                const Icon = iconForAccount(u);
                return (
                  <button key={u.email} type="button" disabled={busy} onClick={() => doLogin(u.email, "provida123")} style={{ display: "flex", alignItems: "center", gap: 11, textAlign: "left", background: "#fafcfa", border: "1.5px solid #d4e0d8", borderRadius: 11, padding: "9px 12px", cursor: busy ? "wait" : "pointer" }}>
                    <div style={{ width: 30, height: 30, borderRadius: 999, background: "#eef5ee", color: "#1a3c2a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={14} /></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#1a3c2a" }}>{u.fullName}</div>
                      <div style={{ fontSize: 11.5, color: "#6b7e72" }}>{u.profileLabel}</div>
                    </div>
                    <ChevronRight size={16} color="#6b7e72" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
