/* ---------------------------------------------------------------
   Provida Contratos — raiz do app.

   Toda a origem de dados agora é o backend FastAPI (provida-backend):
   login via JWT, dados carregados dos endpoints, e cada ação é uma
   chamada HTTP. O front não guarda seed nem recalcula regra de negócio
   — status de contrato/SLA e o inbox de pendências vêm prontos da API.
--------------------------------------------------------------- */
import React, { useState, useEffect, useCallback } from "react";
import { Menu } from "lucide-react";

import { T, FONTS, LOGO_DATA_URI } from "./lib/tokens";
import { isManagerProfile } from "./lib/format";
import { LIFECYCLE_AGUARDANDO_PREENCHIMENTO } from "./lib/constants";
import { api, ApiError, getToken, getStoredUser, clearSession } from "./api";

import { Toast } from "./components/primitives";
import { Sidebar } from "./components/Sidebar";
import { LoginScreen } from "./pages/LoginScreen";
import { Dashboard } from "./pages/Dashboard";
import { MyContractsPage } from "./pages/MyContractsPage";
import { ContractsPage } from "./pages/ContractsPage";
import { ContractDetail } from "./pages/ContractDetail";
import { ContractRequestDetail } from "./pages/ContractRequestDetail";
import { AlertDetail } from "./pages/AlertDetail";
import { UsersPage } from "./pages/UsersPage";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [booting, setBooting] = useState(!!getToken());

  const [contracts, setContracts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [pendencias, setPendencias] = useState([]);
  const [directory, setDirectory] = useState([]); // pessoas p/ seletores (todos autenticados)
  const [users, setUsers] = useState([]);          // lista completa (só Qualidade/Admin)

  const [view, setView] = useState("my-contracts");
  const [selectedId, setSelectedId] = useState(null);
  const [selectedAlertId, setSelectedAlertId] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [dashFilter, setDashFilter] = useState("todos");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

  const isManager = currentUser ? isManagerProfile(currentUser) : false;

  const loadAll = useCallback(async (user) => {
    const [cs, als, reqs, pend, dir] = await Promise.all([
      api.listContracts(false), api.listAlerts(), api.listRequests(), api.listPendencias(), api.directory(),
    ]);
    setContracts(cs); setAlerts(als); setRequests(reqs); setPendencias(pend); setDirectory(dir);
    if (user && !isManagerProfile(user)) {
      setUsers(await api.listUsers());
    } else {
      setUsers([]);
    }
  }, []);

  // Restaura a sessão salva (token no localStorage) ao abrir o app.
  useEffect(() => {
    if (!currentUser) { setBooting(false); return; }
    (async () => {
      try { await loadAll(currentUser); }
      catch (e) { if (e instanceof ApiError && e.status === 401) doLogout(); }
      finally { setBooting(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Executa uma ação contra a API, recarrega os dados e trata erros de forma uniforme. */
  const guard = async (fn, { reload = true, successMsg } = {}) => {
    try {
      const result = await fn();
      if (reload) await loadAll(currentUser);
      if (successMsg) showToast(successMsg);
      return result;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { doLogout(); return; }
      showToast(e?.message || "Ocorreu um erro.");
      throw e;
    }
  };

  const doLogin = async (email, password) => {
    const user = await api.login(email, password);
    setCurrentUser(user);
    setSelectedId(null); setSelectedAlertId(null); setSelectedRequestId(null);
    setView(isManagerProfile(user) ? "my-contracts" : "dashboard");
    await loadAll(user);
  };

  const doLogout = () => {
    clearSession();
    setCurrentUser(null);
    setContracts([]); setAlerts([]); setRequests([]); setPendencias([]); setDirectory([]); setUsers([]);
    setSelectedId(null); setSelectedAlertId(null); setSelectedRequestId(null);
  };

  const goToContract = (id) => { setSelectedId(id); setView("detail"); };
  const goToAlert = (id) => { setSelectedAlertId(id); setView("alert-detail"); };
  const goToRequest = (id) => { setSelectedRequestId(id); setView("request-detail"); };

  /* ---------------- Ações (cada uma vira chamada HTTP) ---------------- */
  const createRequest = (payload) => guard(async () => {
    const raw = await api.createRequest(payload);
    await loadAll(currentUser);
    goToRequest(raw.id);
    showToast("Solicitação enviada");
  }, { reload: false });

  const decideRequest = (requestId, decision, comment) => guard(
    () => api.decideRequest(requestId, decision, comment),
    { successMsg: decision === "concordar" ? "Concordância registrada — enviado para a Qualidade"
      : decision === "aprovar" ? "Solicitação aprovada — responsável já pode preencher o contrato"
      : "Solicitação recusada" },
  );

  const createContract = (payload) => guard(async () => {
    const raw = await api.createContract(payload);
    await loadAll(currentUser);
    goToContract(raw.id);
    showToast("Contrato cadastrado");
  }, { reload: false });

  const fillContract = (id, payload) => guard(() => api.fillContract(id, payload), { successMsg: "Contrato publicado" });
  const addSla = (id, payload) => guard(() => api.addSla(id, payload), { successMsg: "SLA cadastrado" });
  const addResult = (slaId, payload) => guard(() => api.addResult(slaId, payload), { successMsg: "Resultado registrado" });
  const addNc = (id, payload) => guard(() => api.addNonConformity(id, payload), { successMsg: "Não conformidade registrada" });
  const acknowledge = (id, profile) => guard(() => api.acknowledge(id, profile), { successMsg: "Ciência registrada" });

  const resendAlert = (id) => guard(() => api.resendAlert(id), { successMsg: "Alerta reenviado" });
  const respondAlert = (id, data) => guard(() => api.respondAlert(id, {
    opinion: data.opinion, decision: data.decision, action: data.action,
    action_deadline: data.actionDeadline || null, observations: data.observations, recipient_ids: data.recipientIds,
  }));

  const exportExcel = async () => { try { await api.exportExcel(); showToast("Planilha gerada"); } catch (e) { if (e instanceof ApiError && e.status === 401) return doLogout(); showToast(e?.message || "Erro ao exportar."); } };

  const updateUser = (id, patch) => guard(() => api.updateUser(id, patch));
  const createUser = (payload) => guard(() => api.createUser(payload));
  const resetPassword = (id, pw) => guard(() => api.resetPassword(id, pw), { reload: false });

  /* ------------------------------ render ------------------------------ */
  const publishedContracts = contracts.filter((c) => c.lifecycleStatus !== LIFECYCLE_AGUARDANDO_PREENCHIMENTO);
  const selected = contracts.find((c) => c.id === selectedId);
  const selectedAlert = alerts.find((a) => a.id === selectedAlertId);
  const selectedAlertContract = selectedAlert ? contracts.find((c) => c.id === selectedAlert.contractId) : null;
  const selectedRequest = requests.find((r) => r.id === selectedRequestId);
  const effectiveView = isManager && (view === "dashboard" || view === "contracts" || view === "users") ? "my-contracts" : view;

  if (booting) {
    return <div style={{ minHeight: 400, display: "flex", alignItems: "center", justifyContent: "center", color: T.textMuted, fontFamily: "'Inter', sans-serif" }}>Carregando…</div>;
  }
  if (!currentUser) return <LoginScreen onLogin={doLogin} />;

  return (
    <div className="font-body" style={{ background: T.bg, minHeight: 600, color: T.text }}>
      <style>{FONTS}{`
        @media (min-width: 861px) { .sidebar-el { transform: translateX(0) !important; } .main-el { margin-left: 232px; } .hamburger-el { display: none !important; } }
        @media (max-width: 860px) { .sidebar-el { transform: translateX(-100%); } .main-el { margin-left: 0; } }
        * { box-sizing: border-box; }
      `}</style>

      <Toast toast={toast} />
      <Sidebar view={effectiveView} setView={setView} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} alertCount={pendencias.length} currentUser={currentUser} isManager={isManager} onLogout={doLogout} />

      <div className="main-el">
        <div className="hamburger-el" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: T.primary }}>
          <button onClick={() => setMobileOpen(true)} style={{ background: "rgba(255,255,255,0.14)", border: "none", borderRadius: 8, padding: 7, cursor: "pointer", display: "flex" }}><Menu size={17} color="#fff" /></button>
          <div style={{ background: "#fff", borderRadius: 7, padding: "5px 8px", display: "inline-block" }}><img src={LOGO_DATA_URI} alt="Complexo Médico Provida" style={{ width: 92, height: "auto", display: "block" }} /></div>
        </div>

        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 22px 60px" }}>
          {effectiveView === "dashboard" && <Dashboard contracts={publishedContracts} alerts={alerts} requests={requests} pendencias={pendencias} goToContract={goToContract} goToAlert={goToAlert} goToRequest={goToRequest} filter={dashFilter} setFilter={setDashFilter} currentUser={currentUser} />}
          {effectiveView === "my-contracts" && <MyContractsPage contracts={contracts} allAlerts={alerts} requests={requests} pendencias={pendencias} users={directory} goToContract={goToContract} goToAlert={goToAlert} goToRequest={goToRequest} onCreateRequest={createRequest} currentUser={currentUser} isManager={isManager} />}
          {effectiveView === "contracts" && <ContractsPage contracts={publishedContracts} alerts={alerts} users={directory} currentUser={currentUser} goToContract={goToContract} onCreate={createContract} onExport={exportExcel} />}
          {effectiveView === "users" && <UsersPage users={users} onUpdate={updateUser} onCreate={createUser} onReset={resetPassword} showToast={showToast} />}
          {effectiveView === "detail" && selected && <ContractDetail contract={selected} onBack={() => setView(isManager ? "my-contracts" : "contracts")} onFill={fillContract} onAddSla={addSla} onAddResult={addResult} onAddNc={addNc} onAck={acknowledge} contractAlerts={alerts} goToAlert={goToAlert} showToast={showToast} currentUser={currentUser} isManager={isManager} />}
          {effectiveView === "alert-detail" && selectedAlert && (
            <AlertDetail alert={selectedAlert} contract={selectedAlertContract} users={directory} onBack={() => setView(isManager ? "my-contracts" : "dashboard")} onResend={resendAlert} onRespond={respondAlert} onOpenContract={() => selectedAlertContract && goToContract(selectedAlertContract.id)} currentUser={currentUser} isManager={isManager} />
          )}
          {effectiveView === "request-detail" && selectedRequest && (
            <ContractRequestDetail request={selectedRequest} currentUser={currentUser} isManager={isManager} onBack={() => setView(isManager ? "my-contracts" : "dashboard")} onDecide={decideRequest} />
          )}
        </div>
      </div>
    </div>
  );
}
