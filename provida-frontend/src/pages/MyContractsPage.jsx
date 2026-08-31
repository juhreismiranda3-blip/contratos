/* Meus Contratos (home do gestor; também acessível à Qualidade). */
import React, { useState } from "react";
import { Plus, AlertTriangle, FilePlus2 } from "lucide-react";
import { T } from "../lib/tokens";
import { pluralize, fmtTime } from "../lib/format";
import { getStatusCounts, portfolioCompliance, enrichContracts, sortEnriched } from "../lib/analytics";
import { Card, GhostButton, PrimaryButton } from "../components/primitives";
import { ContractsTable, RequestsTable, PendenciaCard, PendenciasEmpty } from "../components/tables";
import { RequestContractModal } from "./ContractsPage";

export function MyContractsPage({ contracts, allAlerts, requests, pendencias, users, goToContract, goToAlert, goToRequest, onCreateRequest, currentUser, isManager }) {
  const [filter, setFilter] = useState("todos");
  const [showRequest, setShowRequest] = useState(false);
  const mine = contracts; // o backend já aplica a visibilidade (RLS) para o gestor
  const myRequests = requests.filter((r) => r.requestedByName === currentUser.fullName).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const myCounts = getStatusCounts(mine);
  const enrichedMine = enrichContracts(mine, allAlerts);
  const attentionCount = myCounts.Atenção + myCounts.Crítico;
  const now = new Date();

  const filtered = enrichedMine.filter((c) => {
    const isOwner = c.owner === currentUser.fullName;
    const inSector = c.participants.some((p) => p.name === currentUser.fullName) || c.involvedSectors.includes(currentUser.setorPrincipal);
    const awaitingMyAck = c.participants.some((p) => p.name === currentUser.fullName) && !c.acknowledgments.some((a) => a.userName === currentUser.fullName);
    if (filter === "todos") return true;
    if (filter === "responsavel") return isOwner;
    if (filter === "setor") return inSector && !isOwner;
    if (filter === "ciencia") return awaitingMyAck;
    return true;
  });
  const sorted = sortEnriched(filtered, "critico");
  const tabs = [{ key: "todos", label: "Todos" }, { key: "responsavel", label: "Sou responsável" }, { key: "setor", label: "Participo pelo setor" }, { key: "ciencia", label: "Aguardando minha ciência" }];

  const alertPendCount = pendencias.filter((p) => p.kind === "alerta").length;
  const reqPendCount = pendencias.filter((p) => p.kind === "concordancia" || p.kind === "aprovacao").length;
  const ackPendCount = pendencias.filter((p) => p.kind === "ciencia").length;
  const openPendencia = (p) => (p.kind === "alerta" ? goToAlert(p.refId) : p.kind === "ciencia" || p.kind === "preencher" ? goToContract(p.contractId) : goToRequest(p.refId));
  let cta = null;
  if (alertPendCount > 0) cta = { label: `Resolver alertas (${alertPendCount})`, color: T.bad, onClick: () => openPendencia(pendencias[0]) };
  else if (reqPendCount > 0) cta = { label: `Analisar solicitações (${reqPendCount})`, color: T.primary, onClick: () => openPendencia(pendencias.find((p) => p.kind === "aprovacao" || p.kind === "concordancia")) };
  else if (ackPendCount > 0) cta = { label: `Dar ciência (${ackPendCount})`, color: T.warn, onClick: () => openPendencia(pendencias[0]) };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 6 }}>
        <div>
          <h1 className="font-heading" style={{ fontSize: 21, fontWeight: 800, color: T.text, margin: "0 0 3px" }}>{isManager ? `Olá, ${currentUser.fullName.split(" ")[0]}` : "Meus contratos"}</h1>
          <p style={{ color: T.textMuted, fontSize: 13.5, margin: 0 }}>
            {attentionCount > 0 ? `${attentionCount} ${pluralize(attentionCount, "dos seus contratos exige", "dos seus contratos exigem")} atenção hoje.` : "Todos os seus contratos estão dentro da meta."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <GhostButton onClick={() => setShowRequest(true)}><Plus size={15} /> Solicitar novo contrato</GhostButton>
          {cta && <PrimaryButton onClick={cta.onClick} style={{ background: cta.color }}>{cta.label} →</PrimaryButton>}
        </div>
      </div>
      <div style={{ fontSize: 11.5, color: T.textMuted, marginBottom: 18 }}>Atualizado hoje às {fmtTime(now)} · próxima atualização às {fmtTime(new Date(now.getTime() + 15 * 60000))}</div>

      {isManager && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 16 }}>
          <Card style={{ padding: "14px 16px" }}><div style={{ fontSize: 12, color: T.textMuted, fontWeight: 600, marginBottom: 6 }}>Contratos sob sua gestão</div><div className="font-heading" style={{ fontSize: 24, fontWeight: 800, color: T.primary }}>{mine.length}</div></Card>
          <Card style={{ padding: "14px 16px" }}><div style={{ fontSize: 12, color: T.textMuted, fontWeight: 600, marginBottom: 6 }}>Pendências</div><div className="font-heading" style={{ fontSize: 24, fontWeight: 800, color: pendencias.length ? T.bad : T.good }}>{pendencias.length}</div></Card>
          <Card style={{ padding: "14px 16px" }}><div style={{ fontSize: 12, color: T.textMuted, fontWeight: 600, marginBottom: 6 }}>Cumprimento médio</div><div className="font-heading" style={{ fontSize: 24, fontWeight: 800, color: T.primary }}>{portfolioCompliance(mine).current}%</div></Card>
        </div>
      )}

      <Card style={{ padding: 0, marginBottom: 16, overflow: "hidden", borderLeft: pendencias.length ? `3px solid ${T.bad}` : undefined }}>
        <div style={{ padding: "11px 16px", display: "flex", alignItems: "center", gap: 8, borderBottom: `1px solid ${T.border}` }}>
          <AlertTriangle size={16} color={pendencias.length ? T.bad : T.textMuted} />
          <span className="font-heading" style={{ fontWeight: 700, fontSize: 13.5, color: T.text }}>{pendencias.length} {pluralize(pendencias.length, "pendência", "pendências")}</span>
        </div>
        {pendencias.length ? pendencias.map((p) => <PendenciaCard key={p.id} p={p} onOpen={openPendencia} />) : <PendenciasEmpty />}
      </Card>

      {myRequests.length > 0 && (
        <Card style={{ padding: 0, marginBottom: 16, overflow: "hidden" }}>
          <div style={{ padding: "11px 16px", display: "flex", alignItems: "center", gap: 8, borderBottom: `1px solid ${T.border}` }}><FilePlus2 size={15} color={T.primary} /><span className="font-heading" style={{ fontWeight: 700, fontSize: 13.5, color: T.text }}>Suas solicitações</span></div>
          <RequestsTable requests={myRequests} onOpen={goToRequest} />
        </Card>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {tabs.map((t) => <button key={t.key} onClick={() => setFilter(t.key)} style={{ padding: "7px 13px", borderRadius: 999, fontSize: 12.5, fontWeight: 600, cursor: "pointer", border: `1px solid ${filter === t.key ? T.primary : T.border}`, background: filter === t.key ? T.primaryLight : "#fff", color: filter === t.key ? T.primary : T.text }}>{t.label}</button>)}
      </div>

      <Card style={{ overflow: "hidden" }}><ContractsTable contracts={sorted} onOpen={goToContract} /></Card>

      {showRequest && <RequestContractModal currentUser={currentUser} users={users} onClose={() => setShowRequest(false)} onCreate={(r) => { onCreateRequest(r); setShowRequest(false); }} />}
    </div>
  );
}
