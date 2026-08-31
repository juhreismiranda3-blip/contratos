/* Constantes de domínio compartilhadas pela UI (rótulos, estados, critérios). */

/** Estados do fluxo de solicitação de novo contrato intersetorial. */
export const REQ_AGUARDANDO_CONCORDANCIA = "Aguardando concordância";
export const REQ_AGUARDANDO_QUALIDADE = "Aguardando aprovação da Qualidade";
export const REQ_APROVADO = "Aprovado";
export const REQ_REJEITADO = "Rejeitado";

/** Estado do contrato entre a aprovação da Qualidade e o preenchimento do documento. */
export const LIFECYCLE_AGUARDANDO_PREENCHIMENTO = "Aguardando preenchimento";

/** Os 6 critérios fixos de acordo entre as partes em todo contrato intersetorial Provida. */
export const AGREEMENT_CRITERIA = ["Funcionalidade", "Qualidade", "Prazo/Tempo", "Imagem", "Relacionamento", "Preço"];

export const CRITERIA_LABEL = {
  ambos: "Crítico mensal + recorrência",
  critico_mensal: "Resultado crítico no mês",
  recorrencia_3meses: "Recorrência (3 meses)",
};

export const DECISIONS = ["Concordo com o apontamento", "Questiono o resultado apresentado", "Encaminhado ao fornecedor"];

export const SORT_OPTIONS = [
  { key: "critico", label: "Mais crítico" },
  { key: "pior", label: "Pior cumprimento" },
  { key: "vencimento", label: "Vencimento mais próximo" },
];
