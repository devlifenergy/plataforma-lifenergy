/**
 * Lifenergy Digital | Modelo Matemático V2 | Etapa 2B (Sandbox)
 * Preparação e cálculo EXPERIMENTAL de dados com codificação metodológica revisada.
 *
 * Segurança metodológica:
 * - não interpreta respostas por IA nem atribui pontos automaticamente;
 * - bloqueia tempos ausentes/interrompidos ou codificação incompleta;
 * - valida fractal aplicado contra a matriz oficial e obtém k/n dessa matriz;
 * - exige justificativa, confiança, codebook e revisor identificado em cada decisão;
 * - não consulta/grava Supabase, não altera V1 e não produz relatório público.
 */
import { auditMeasuredTiming } from './realTimingAudit';
import type { FractalTimingRow, TimingAudit } from './realTimingAudit';
import { calculateLifenergyV2 } from './core';
import type { CalculationInput } from './core';
import { auditFractalMatrix, resolveAppliedFractal } from './matrixAdapter';
import { point } from './matrix';
import type { PointId } from './matrix';

export const CODING_SCHEMA_VERSION = 'lifenergy_v2_supervised_coding_2b_v1' as const;
export const CODEBOOK_VERSION = 'lifenergy_codebook_v1' as const;

export type CodingDecision = {
  fractalPosition: number;
  responseOrder: number;
  /** Código de um dos 18 pontos de conexão, escolhido por pessoa habilitada. */
  principal: string;
  /** Um segundo ponto é opcional; ausência explícita deve ser null. */
  secondary: string | null;
  /** Núcleo de sentido que fundamenta a atribuição, não precisa conter a resposta inteira. */
  rationale: string;
  /** Marcador de processo, NÃO altera os pesos do modelo matemático. */
  confidence: 'alta' | 'media' | 'baixa';
  codebookVersion: string;
  coderRef: string;
  reviewerRef: string;
  reviewedAt: string;
  status: 'approved' | 'draft' | 'rejected';
};

export type CodingIssue = {
  fractalPosition: number | null;
  responseOrder: number | null;
  code:
    | 'TIMING_AUDIT_FAILED'
    | 'SOURCE_REFERENCE_INVALID'
    | 'CATALOG_INVALID'
    | 'APPLIED_FRACTAL_INVALID'
    | 'CODING_DUPLICATED'
    | 'CODING_MISSING'
    | 'CODING_EXTRA'
    | 'CODING_POINT_INVALID'
    | 'CODING_RATIONALE_MISSING'
    | 'CODING_CONFIDENCE_INVALID'
    | 'CODING_APPROVAL_MISSING'
    | 'CODING_REVIEW_INVALID'
    | 'CODING_CODEBOOK_INVALID';
  detail: string;
};

export type ReviewedPreparation = {
  schemaVersion: typeof CODING_SCHEMA_VERSION;
  sourceId: string;
  timingAudit: TimingAudit;
  codingDecisionsExpected: number;
  codingDecisionsReceived: number;
  readyForExperimentalCalculation: boolean;
  /** null em qualquer pendência; nunca completa os dados por inferência. */
  calculationInput: CalculationInput | null;
  issues: CodingIssue[];
};

const correctIsoTimestamp = (v: string) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 19) === v.slice(0, 19);

const nonemptyIdentifier = (v: unknown) =>
  typeof v === 'string' && v.trim().length >= 2 && v.trim().length <= 128;

const keyOf = (position: number, order: number) => `${position}:${order}`;

/**
 * Os dados de campo devem vir de UMA mesma journey_response, filtrados pelo chamador.
 * As decisões devem ser assinadas no processo humano, e NÃO geradas por este módulo.
 * O resultado somente habilita experimento; não homologa validade interpretativa.
 */
export function prepareReviewedCalculation(
  rows: readonly FractalTimingRow[],
  decisions: readonly CodingDecision[],
  sourceId: string,
): ReviewedPreparation {
  const timingAudit = auditMeasuredTiming(rows);
  const issues: CodingIssue[] = [];
  const add = (position: number | null, order: number | null, code: CodingIssue['code'], detail: string) =>
    issues.push({ fractalPosition: position, responseOrder: order, code, detail });

  if (!timingAudit.canAnalyzeMeasuredTiming) {
    add(null, null, 'TIMING_AUDIT_FAILED', 'A auditoria instrumental 2A deve ser integralmente aprovada.');
  }
  if (!nonemptyIdentifier(sourceId)) {
    add(null, null, 'SOURCE_REFERENCE_INVALID', 'Identificador da aplicação é obrigatório para rastreabilidade.');
  }
  const inventory = auditFractalMatrix();
  if (!inventory.ready) {
    add(null, null, 'CATALOG_INVALID', 'Matriz oficial incompleta/inconsistente; requer revisão.');
  }

  const fractalSpecs = new Map<number, ReturnType<typeof resolveAppliedFractal>>();
  for (const row of rows) {
    try {
      const specification = resolveAppliedFractal(
        row.vortex ?? '', row.connection_point ?? '', row.fractal_code ?? '',
      );
      fractalSpecs.set(row.position, specification);
    } catch {
      add(row.position, null, 'APPLIED_FRACTAL_INVALID', 'Fractal não pertence ao ponto/vórtice informado no catálogo.');
    }
  }

  const decisionsMap = new Map<string, CodingDecision>();
  const validPositions = new Set(rows.map(r => r.position));
  for (const d of decisions) {
    const key = keyOf(d.fractalPosition, d.responseOrder);
    if (!validPositions.has(d.fractalPosition) || ![1, 2, 3].includes(d.responseOrder)) {
      add(d.fractalPosition, d.responseOrder, 'CODING_EXTRA', 'Decisão não corresponde a uma resposta da aplicação.');
      continue;
    }
    if (decisionsMap.has(key)) {
      add(d.fractalPosition, d.responseOrder, 'CODING_DUPLICATED', 'Mais de uma codificação para a resposta.');
      continue;
    }
    decisionsMap.set(key, d);
    if (!point(d.principal) || (d.secondary !== null && !point(d.secondary)) || d.principal === d.secondary) {
      add(d.fractalPosition, d.responseOrder, 'CODING_POINT_INVALID', 'Pontos principal/secundário inválidos ou iguais.');
    }
    if (typeof d.rationale !== 'string' || d.rationale.trim().length < 8 || d.rationale.length > 2000) {
      add(d.fractalPosition, d.responseOrder, 'CODING_RATIONALE_MISSING', 'Justificativa metodológica é obrigatória (8 a 2000 caracteres).');
    }
    if (!['alta', 'media', 'baixa'].includes(d.confidence)) {
      add(d.fractalPosition, d.responseOrder, 'CODING_CONFIDENCE_INVALID', 'Grau de confiança inválido.');
    }
    if (d.codebookVersion !== CODEBOOK_VERSION) {
      add(d.fractalPosition, d.responseOrder, 'CODING_CODEBOOK_INVALID', 'Versão de codebook não reconhecida.');
    }
    if (d.status !== 'approved') {
      add(d.fractalPosition, d.responseOrder, 'CODING_APPROVAL_MISSING', 'A codificação precisa ser aprovada por revisor.');
    }
    if (!nonemptyIdentifier(d.coderRef) || !nonemptyIdentifier(d.reviewerRef) ||
        d.coderRef.trim() === d.reviewerRef.trim() ||
        !correctIsoTimestamp(d.reviewedAt)) {
      add(d.fractalPosition, d.responseOrder, 'CODING_REVIEW_INVALID', 'Codificador, revisor distinto e data UTC válida são obrigatórios.');
    }
  }

  for (const row of rows) {
    for (const responseOrder of [1, 2, 3]) {
      if (!decisionsMap.has(keyOf(row.position, responseOrder))) {
        add(row.position, responseOrder, 'CODING_MISSING', 'Resposta ainda não possui decisão revisada.');
      }
    }
  }

  const readyForExperimentalCalculation = issues.length === 0;
  let calculationInput: CalculationInput | null = null;
  if (readyForExperimentalCalculation) {
    calculationInput = {
      sourceId: sourceId.trim(),
      timingSource: 'measured',
      fractals: [...rows].sort((a, b) => a.position - b.position).map(row => {
        const spec = fractalSpecs.get(row.position)!;
        const responseData = ([1, 2, 3] as const).map(order => {
          const d = decisionsMap.get(keyOf(row.position, order))!;
          const hierarchy = row[`hierarchy_${order}` as 'hierarchy_1' | 'hierarchy_2' | 'hierarchy_3'] as 1 | 2 | 3;
          const durationMs = row[`response_${order}_duration_ms` as 'response_1_duration_ms' | 'response_2_duration_ms' | 'response_3_duration_ms']!;
          return {
            order, hierarchy, durationSeconds: durationMs / 1000,
            principal: d.principal as PointId,
            secondary: d.secondary as PointId | null,
          };
        });
        return { ...spec, responses: responseData as CalculationInput['fractals'][number]['responses'] };
      }),
    };
  }

  return {
    schemaVersion: CODING_SCHEMA_VERSION,
    sourceId: sourceId.trim(),
    timingAudit,
    codingDecisionsExpected: rows.length * 3,
    codingDecisionsReceived: decisions.length,
    readyForExperimentalCalculation,
    calculationInput,
    issues,
  };
}

/** Sem gravação, sem IA e sem publicação de relatórios. */
export function calculateReviewedExperimentalV2(preparation: ReviewedPreparation) {
  if (!preparation.readyForExperimentalCalculation || !preparation.calculationInput) {
    throw new Error('Cálculo V2 bloqueado: auditoria e/ou codificação não aprovadas.');
  }
  return {
    status: 'experimental_not_approved_for_reports' as const,
    schemaVersion: CODING_SCHEMA_VERSION,
    sourceId: preparation.sourceId,
    result: calculateLifenergyV2(preparation.calculationInput),
  };
}
