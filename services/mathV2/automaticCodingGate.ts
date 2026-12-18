/**
 * Lifenergy V2 — codificação automática EXPERIMENTAL.
 * Validação determinística de classificações; sem IA, banco ou escrita.
 * Não substitui o codebook metodológico aprovado. Nunca força classificações ambíguas.
 */
export const AUTOMATIC_CODING_SCHEMA = 'lifenergy_v2_automatic_experimental_v1' as const;

export type CodingObservation = {
  fractalPosition: number;
  responseOrder: number;
  text: string;
  justification: string;
};

export type AutomaticDecision = {
  fractalPosition: number;
  responseOrder: number;
  principal: string | null;
  secondary: string | null;
  /** Porção literal da resposta ou da justificativa. */
  evidence: string;
  rationale: string;
  /** Autodeclaração do classificador, NÃO probabilidade estatística calibrada. */
  confidence: 'alta' | 'media' | 'baixa';
  outcome: 'coded' | 'uncertain';
};

export type CodingGateIssue = { code: string; key: string | null; detail: string };
export type CodingGateResult = {
  acceptedForExperiment: boolean;
  expected: number;
  received: number;
  decisions: AutomaticDecision[];
  issues: CodingGateIssue[];
};

type Dict = Record<string, unknown>;
const asObject = (value: unknown): Dict | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Dict : null;
const keyOf = (f: number, r: number) => `${f}:${r}`;
const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const quoteClean = (s: string) => s.trim().replace(/^["“”'«»]+|["“”'«»]+$/g, '');
const validText = (v: unknown, min: number, max: number): v is string =>
  typeof v === 'string' && v.trim().length >= min && v.length <= max;

/** A prova textual tem de constar literalmente no formulário, sem texto externo. */
export function isGroundedEvidence(evidence: string, observation: CodingObservation): boolean {
  const fragment = clean(quoteClean(evidence));
  return fragment.length >= 4 &&
    (clean(observation.text).includes(fragment) || clean(observation.justification).includes(fragment));
}

export function validateAutomaticBatch(
  observations: readonly CodingObservation[],
  modelOutput: unknown,
  allowedPointIds: readonly string[],
  approvedKeys: readonly string[] = [],
): CodingGateResult {
  const issues: CodingGateIssue[] = [];
  const add = (code: string, key: string | null, detail: string) => issues.push({ code, key, detail });
  const ids = new Set(allowedPointIds);
  const approved = new Set(approvedKeys);
  if (ids.size !== 18) add('CATALOG_INVALID', null, 'São necessários exatamente 18 pontos distintos.');
  if (observations.length < 3 || observations.length > 9 || observations.length % 3 !== 0) {
    add('SOURCE_COUNT_INVALID', null, 'Esperadas três respostas por fractal, em 1 a 3 fractais.');
  }
  const expected = new Map<string, CodingObservation>();
  for (const o of observations) {
    const key = keyOf(o.fractalPosition, o.responseOrder);
    if (!Number.isInteger(o.fractalPosition) || o.fractalPosition < 1 || o.fractalPosition > 3 ||
        ![1,2,3].includes(o.responseOrder) || expected.has(key)) {
      add('SOURCE_REFERENCE_INVALID', key, 'Identificação de resposta ausente, inválida ou repetida.');
    }
    if (!validText(o.text, 1, 10000) || !validText(o.justification, 1, 10000)) {
      add('SOURCE_TEXT_INVALID', key, 'Resposta e justificativa são obrigatórias.');
    }
    expected.set(key, o);
  }
  const payload = asObject(modelOutput);
  if (payload?.schemaVersion !== AUTOMATIC_CODING_SCHEMA || !Array.isArray(payload?.decisions)) {
    add('SCHEMA_INVALID', null, 'Saída não corresponde ao contrato de codificação automática.');
    return { acceptedForExperiment: false, expected: observations.length, received: 0, decisions: [], issues };
  }
  const received = payload.decisions as unknown[];
  if (received.length !== observations.length) {
    add('CARDINALITY_INVALID', null, `Esperadas ${observations.length} decisões, recebidas ${received.length}.`);
  }
  const decisions: AutomaticDecision[] = [];
  const seen = new Set<string>();
  for (const item of received) {
    const d = asObject(item);
    if (!d || !Number.isInteger(d.fractalPosition) || !Number.isInteger(d.responseOrder)) {
      add('DECISION_STRUCTURE_INVALID', null, 'Decisão sem fractal e ordem válidos.');
      continue;
    }
    const key = keyOf(d.fractalPosition as number, d.responseOrder as number);
    if (seen.has(key)) add('DECISION_DUPLICATED', key, 'Decisão duplicada.');
    seen.add(key);
    const source = expected.get(key);
    if (!source) add('DECISION_EXTRA', key, 'Decisão fora do formulário consultado.');
    if (d.outcome !== 'coded' && d.outcome !== 'uncertain') {
      add('OUTCOME_INVALID', key, 'Estado de classificação desconhecido.');
      continue;
    }
    if (!['alta','media','baixa'].includes(String(d.confidence))) {
      add('CONFIDENCE_INVALID', key, 'Grau de confiança desconhecido.');
    }
    if (!validText(d.rationale, 8, 1000)) add('RATIONALE_INVALID', key, 'Motivo metodológico ausente ou excessivo.');
    if (d.outcome === 'uncertain') {
      add('UNCERTAIN', key, 'Classificação ambígua: não utilizar no cálculo V2.');
      if (d.principal !== null || d.secondary !== null) {
        add('UNCERTAIN_WITH_POINTS', key, 'A incerteza não pode ser acompanhada de pontos afirmados.');
      }
    } else {
      if (typeof d.principal !== 'string' || !ids.has(d.principal) ||
          (d.secondary !== null && (typeof d.secondary !== 'string' || !ids.has(d.secondary))) ||
          d.secondary === d.principal) {
        add('POINT_INVALID', key, 'Pontos fora dos 18 válidos, iguais ou nulos.');
      }
      if (d.confidence === 'baixa' && !approved.has(key)) add('CONFIDENCE_LOW', key, 'Baixa confiança bloqueia cálculo experimental salvo codificação histórica homologada.');
      if (!validText(d.evidence, 4, 450) || (source && !isGroundedEvidence(d.evidence as string, source))) {
        add('EVIDENCE_NOT_GROUNDED', key, 'Trecho de evidência não encontrado na resposta nem justificativa.');
      }
    }
    decisions.push({
      fractalPosition: d.fractalPosition as number,
      responseOrder: d.responseOrder as number,
      principal: typeof d.principal === 'string' ? d.principal : null,
      secondary: typeof d.secondary === 'string' ? d.secondary : null,
      evidence: typeof d.evidence === 'string' ? d.evidence : '',
      rationale: typeof d.rationale === 'string' ? d.rationale : '',
      confidence: d.confidence === 'alta' || d.confidence === 'media' ? d.confidence : 'baixa',
      outcome: d.outcome as 'coded' | 'uncertain',
    });
  }
  for (const key of expected.keys()) if (!seen.has(key)) add('DECISION_MISSING', key, 'Resposta sem classificação.');
  return {
    acceptedForExperiment: issues.length === 0,
    expected: observations.length,
    received: received.length,
    decisions: decisions.sort((a,b)=>a.fractalPosition-b.fractalPosition || a.responseOrder-b.responseOrder),
    issues,
  };
}
