/**
 * PDI Corporativo Lifenergy V2 — contrato canônico da geração.
 *
 * Escopo: geração prospectiva do documento; não registra acompanhamento,
 * avaliações futuras nem retroalimentação do diagnóstico.
 * Este módulo não altera o gerador legado, o Relatório Lifenergy ou o cálculo.
 */
export const CORPORATE_PDI_V2_MODEL = "pdi_corporativo_lifenergy_v2" as const;
export const CORPORATE_PDI_V2_MILESTONES = [30, 90, 180] as const;

export const CORPORATE_PDI_FUNCTIONAL_LEVELS = [
  "Operacional", "Técnico ou analítico", "Supervisão", "Coordenação",
  "Gerência", "Diretoria", "Presidência",
] as const;

export type CorporatePdiV2Milestone = (typeof CORPORATE_PDI_V2_MILESTONES)[number];
export type CorporatePdiV2FunctionalLevel = (typeof CORPORATE_PDI_FUNCTIONAL_LEVELS)[number];
export type CorporatePdiV2EvidenceOrigin = "lifenergy" | "organizational" | "operational_context";
export type CorporatePdiV2EvidenceStatus = "reported" | "hypothesis" | "proposed" | "not_evaluated";

export interface CorporatePdiV2Context {
  organizationId: string;
  organizationName: string; // automático: cadastro, não campo do formulário
  segment: string; // automático: estratégia corporativa, não campo do formulário
  jobTitle: string; // lista extraída da descrição de cargos da empresa
  department?: string | null; // lista extraída do documento, quando disponível
  functionalLevel: CorporatePdiV2FunctionalLevel;
  responsibilities: string;
  strategicDelivery: string;
  challenges?: string | null;
  currentIndicators?: string | null;
  resourcesAndSupport?: string | null;
  leaderName?: string | null; // exigido somente na formalização
  lifenergyResponsibleName?: string | null; // exigido somente na formalização
  startDate?: string | null; // DD/MM/AAAA, exigido somente na formalização
}

export interface CorporatePdiV2Evidence {
  origin: CorporatePdiV2EvidenceOrigin;
  sourceId: string;
  sourceVersion: string;
  description: string;
  status: CorporatePdiV2EvidenceStatus;
}

export interface CorporatePdiV2Competency {
  code: string;
  name: string;
  definition: string;
  connectionPoint?: string | null;
  observableBehavior: string;
  expectedDelivery: string;
  evidence: CorporatePdiV2Evidence[];
  proposedComplexity: number; // proposed role complexity, not assessment
  priority: "essential" | "important" | "complementary";
}

export interface CorporatePdiV2Action {
  description: string;
  dueDay: number;
  responsible: string;
  support?: string | null;
  dependencyCodes?: string[];
  expectedEvidence: string;
}

export interface CorporatePdiV2Indicator {
  name: string;
  unit: string;
  formulaOrCriterion: string;
  source: string;
  baseline: string | null; // nulo = não avaliado, nunca zero artificial
  proposedTarget: string;
  dueDay: number;
}

export interface CorporatePdiV2Objective {
  competencyCode: string;
  milestone: CorporatePdiV2Milestone;
  objective: string;
  expectedDelivery: string;
  acceptanceCriterion: string;
  actions: CorporatePdiV2Action[];
  indicators: CorporatePdiV2Indicator[];
  reflectionActivity?: { catalogId: string; catalogVersion: string; statement: string } | null;
  evidence: CorporatePdiV2Evidence[];
}

export interface CorporatePdiV2Draft {
  modelVersion: typeof CORPORATE_PDI_V2_MODEL;
  sourceReportId: string;
  sourceReportVersion: string;
  sourceA3Id?: string | null;
  context: CorporatePdiV2Context;
  competencies: CorporatePdiV2Competency[];
  objectives: CorporatePdiV2Objective[];
  initialSynthesis: string;
  resources: string;
  coverSummary: { today: string; day30: string; day90: string; day180: string; firstSteps: string; support: string };
  developmentCycle: { diagnose: string; decode: string; develop: string; sustain: string };
  strategicDirection: string;
  proposedSupport: string[];
  /** A saída contém critérios de revisão para uso externo, não dados de acompanhamento. */
  reviewCriteria: Array<{ milestone: CorporatePdiV2Milestone; criterion: string }>;
  status: "draft";
}

export type CorporatePdiV2ValidationResult = {
  valid: boolean;
  errors: string[];
};

const required = (value: unknown) => typeof value === "string" && value.trim().length > 0;

export function validateCorporatePdiV2Context(
  context: CorporatePdiV2Context,
  phase: "draft" | "formalization" = "draft"
): CorporatePdiV2ValidationResult {
  const errors: string[] = [];
  const fields: Array<[keyof CorporatePdiV2Context, string]> = [
    ["organizationId", "Empresa"], ["organizationName", "Nome da empresa"],
    ["segment", "Segmento de atuação"], ["jobTitle", "Cargo"],
    ["responsibilities", "Atribuições e responsabilidades"],
    ["strategicDelivery", "Entrega estratégica esperada"],
  ];
  for (const [key, label] of fields) {
    if (!required(context[key])) errors.push(`Campo obrigatório ausente: ${label}.`);
  }
  if (!CORPORATE_PDI_FUNCTIONAL_LEVELS.includes(context.functionalLevel)) {
    errors.push("Nível funcional inválido.");
  }
  if (phase === "formalization") {
    if (!required(context.leaderName)) errors.push("Informe a liderança responsável.");
    if (!required(context.lifenergyResponsibleName)) {
      errors.push("Informe o responsável pelo acompanhamento Lifenergy.");
    }
    const date = String(context.startDate ?? "");
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
    const parsed = match
      ? new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])))
      : null;
    if (!match || !parsed || parsed.getUTCDate() !== Number(match[1]) ||
        parsed.getUTCMonth() !== Number(match[2]) - 1 ||
        parsed.getUTCFullYear() !== Number(match[3])) {
      errors.push("Data de início inválida. Use DD/MM/AAAA.");
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateCorporatePdiV2Draft(
  draft: CorporatePdiV2Draft
): CorporatePdiV2ValidationResult {
  const errors = validateCorporatePdiV2Context(draft.context).errors;
  if (draft.modelVersion !== CORPORATE_PDI_V2_MODEL) errors.push("Versão canônica inválida.");
  if (!required(draft.sourceReportId) || !required(draft.sourceReportVersion)) {
    errors.push("Relatório Lifenergy identificado e versionado é obrigatório.");
  }
  if (!required(draft.initialSynthesis) || !required(draft.strategicDirection)) {
    errors.push("Síntese e direção estratégica não podem estar vazias.");
  }
  const codes = new Set<string>();
  for (const competency of draft.competencies) {
    if (!required(competency.code) || codes.has(competency.code)) {
      errors.push("Código de competência ausente ou duplicado.");
    }
    codes.add(competency.code);
    if (!required(competency.name) || !required(competency.definition) || !Number.isInteger(competency.proposedComplexity) || competency.proposedComplexity < 1 || competency.proposedComplexity > 5) errors.push("Competência sem definição ou complexidade proposta válida.");
    if (!required(competency.observableBehavior) || !required(competency.expectedDelivery)) {
      errors.push(`Competência ${competency.code}: comportamento e entrega obrigatórios.`);
    }
    if (!competency.evidence.length) {
      errors.push(`Competência ${competency.code}: ausência de fonte rastreável.`);
    }
    for (const item of competency.evidence) {
      if (!required(item.sourceId) || !required(item.sourceVersion)) {
        errors.push(`Competência ${competency.code}: fonte ou versão ausente.`);
      }
    }
  }
  if (draft.competencies.length === 0 || draft.competencies.length > 3) {
    errors.push("A proposta deve apresentar de uma a três competências prioritárias.");
  }
  for (const obj of draft.objectives) {
    if (!codes.has(obj.competencyCode)) {
      errors.push(`Objetivo vinculado a competência inexistente: ${obj.competencyCode}.`);
    }
    if (!CORPORATE_PDI_V2_MILESTONES.includes(obj.milestone)) {
      errors.push("Marco de objetivo inválido.");
    }
    if (!required(obj.expectedDelivery) || !required(obj.acceptanceCriterion)) {
      errors.push("Objetivo sem entrega verificável ou critério de aceite.");
    }
    if (!required(obj.objective) || !obj.evidence.length || !obj.actions.length || !obj.indicators.length) errors.push("Objetivo sem conteúdo, evidência, ação ou indicador.");
    for (const action of obj.actions) {
      if (!Number.isInteger(action.dueDay) || action.dueDay < 1 || action.dueDay > obj.milestone) {
        errors.push("Prazo de ação fora da janela de 180 dias.");
      }
      if (!required(action.description) || !required(action.responsible) || !required(action.expectedEvidence)) {
        errors.push("Ação sem responsável ou evidência esperada.");
      }
    }
    for (const indicator of obj.indicators) {
      if (!required(indicator.name) || !required(indicator.proposedTarget) || !required(indicator.unit) || !required(indicator.source) ||
          !required(indicator.formulaOrCriterion)) {
        errors.push("Indicador sem unidade, fonte ou critério.");
      }
      if (!Number.isInteger(indicator.dueDay) || indicator.dueDay < 1 ||
          indicator.dueDay > obj.milestone) {
        errors.push("Prazo de indicador inválido.");
      }
    }
  }
  for (const milestone of CORPORATE_PDI_V2_MILESTONES) {
    if (!draft.objectives.some(o => o.milestone === milestone)) errors.push(`Marco ${milestone} dias ausente.`);
    if (!draft.reviewCriteria.some(o => o.milestone === milestone && required(o.criterion))) errors.push(`Critério de revisão para ${milestone} dias ausente.`);
  }
  if (!required(draft.resources) || !draft.proposedSupport.length || Object.values(draft.coverSummary).some(v => !required(v)) || Object.values(draft.developmentCycle).some(v => !required(v))) errors.push("Síntese, recursos ou ciclo de desenvolvimento incompletos.");
  return { valid: errors.length === 0, errors };
}
