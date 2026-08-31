/* Helpers de formatação e apresentação — sem regra de negócio. */
import { T } from "./tokens";

export const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(String(iso).slice(0, 10) + "T00:00:00");
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};
export const fmtMonth = (year, month) => `${MESES[month - 1]}/${String(year).slice(2)}`;
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const addDaysISO = (iso, days) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
export const initialsOf = (name) => (name || "").split(" ").map((s) => s[0]).slice(0, 2).join("");
export const pluralize = (n, singular, plural) => (n === 1 ? singular : plural);
export const fmtTime = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** Perfil "Usuário comum" é o gestor comum — mesma convenção do backend (is_manager_profile). */
export const isManagerProfile = (user) => user?.accessProfile === "Usuário comum";

export function generateDocCode(part1Name) {
  const initials = (part1Name || "XX").split(/\s+/).filter((w) => w.length > 2 || w === w.toUpperCase()).map((w) => w[0]).join("").toUpperCase().slice(0, 4) || "XX";
  return `MP.${initials}-DOC.01`;
}

export function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function trendColor(delta) { if (delta == null) return T.textMuted; if (delta > 0) return T.good; if (delta < 0) return T.bad; return T.textMuted; }
export function fmtDelta(delta) { if (delta == null) return "sem histórico"; if (delta === 0) return "estável"; return `${delta > 0 ? "↑ +" : "↓ "}${Math.abs(delta)} p.p.`; }
