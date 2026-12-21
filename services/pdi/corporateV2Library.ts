/**
 * PDI Corporativo V2 — opções derivadas EXCLUSIVAMENTE da Biblioteca Corporativa.
 *
 * O campo content_text é um sumário técnico dos documentos; não presumir que
 * ele contenha todos os cargos do original. A extração é deliberadamente
 * conservadora: quando não há lista estruturada, retornar opções vazias e
 * sinalizar a necessidade de revisão, sem inventar cargos ou departamentos.
 */
import type { OrganizationDocumentForPdi } from "./corporateKnowledge";

export interface CorporateV2LibraryOptions {
  jobTitles: string[];
  departments: string[];
  segment: string | null;
  jobsSourceDocumentIds: string[];
  strategySourceDocumentIds: string[];
  segmentSourceDocumentIds: string[];
  needsReview: string[];
}

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values.map(normalize)) {
    const key = value.toLocaleLowerCase("pt-BR");
    if (!value || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result.sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function plausibleLabel(value: string): boolean {
  return (
    value.length >= 2 &&
    value.length <= 110 &&
    !/[.!?;]$/.test(value) &&
    !/^(não informado|não consta|não identificado|exemplo|nenhum|não aplicável|a definir)$/i.test(value) &&
    !/\b(?:documento|sumário|objetivo|responsabilidades|competências|descrição do cargo)\s*:/i.test(value)
  );
}

/**
 * Somente listas declaradamente identificadas no sumário, não frases soltas.
 * Para precisão completa a futura indexação deverá registrar entidades
 * estruturadas do arquivo original na importação.
 */
function extractLabeledList(text: string, labels: RegExp): string[] {
  const output: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = labels.exec(line.trim());
    if (!match) continue;
    const value = match[1]?.trim() ?? "";
    if (!value || /não (?:identificad|informad|consta|há)/i.test(value)) continue;
    const tokens = value.split(/\s*\|\s*|\s*;\s*|\s*,\s*(?=[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ])/);
    for (const token of tokens) {
      const cleaned = normalize(token.replace(/^[-•*\d.)\s]+/, ""));
      if (plausibleLabel(cleaned)) output.push(cleaned);
    }
  }
  return unique(output);
}


/** Captura linhas da seção "Cargos e reporte", sem converter outros títulos em cargo. */
function extractJobRoleRows(text: string): string[] {
  const lines = text.split(/\r?\n/);
  let inRoles = false;
  const roles: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (/^[-•*]?\s*Cargos e reporte\s*:/i.test(line)) { inRoles = true; continue; }
    if (inRoles && (/^\d+(?:\.\d+)*\s+/.test(line) || /^[-•*]?\s*(?:Objetivos|Competências|Responsabilidades|Áreas)\s*:/i.test(line))) break;
    if (!inRoles) continue;
    const m = /^[-•*]\s+(.+?)\s*(?:→|->)\s*reporta\b/i.exec(line);
    if (m && plausibleLabel(m[1])) roles.push(m[1]);
  }
  return unique(roles);
}

function extractAreaRows(text: string): string[] {
  const row = text.split(/\r?\n/).find((line) => /^[-•*]?\s*Áreas de entrega\s*:/i.test(line.trim()));
  if (!row) return [];
  const value = row.replace(/^[-•*]?\s*Áreas de entrega\s*:\s*/i, "").replace(/\.$/, "");
  return unique(value.split(/\s*;\s*/).filter(plausibleLabel));
}


/** Use explicit positioning from older summaries, not a guessed industry taxonomy.
 * A culture document can supply the more precise business label only when the
 * strategic summary independently describes the same kind of business.
 */
function extractPositioning(text: string): string[] {
  const matches: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /(?:\bposicionamento como|\bposiciona-se como|\batuamos como|\batua como)\s+(?:uma?\s+)?([^.!?\n;]{3,150})/i.exec(line);
    if (!m || /\b(?:não|pretende|deseja|futuramente)\b/i.test(line.slice(0, m.index))) continue;
    const label = normalize(m[1].replace(/,\s*em contraste com.*$/i, "").replace(/,\s*em comparação com.*$/i, ""));
    if (plausibleLabel(label)) matches.push(label);
  }
  return unique(matches);
}

function corroboratedCultureLabel(text: string, positioning: string): string | null {
  // Only use a direct, positive institutional description rather than a
  // mention of a competitor, client or planned activity.
  const noun = /^(consultoria|indústria|fabricante|distribuidora|prestadora de serviços|empresa de comércio)\b/i.exec(positioning)?.[1];
  if (!noun) return null;
  const escaped = noun.replace(/[.*+?^$(){}|[\]\\]/g, "\\export function extractCorporateV2LibraryOptions(");
  const pattern = new RegExp("\\b(" + escaped + "\\s+(?:em|de)\\s+[^,.!;\\n]{3,90})(?=\\s*[,.;\\n]|$)", "gi");
  const introduction = text.split(/\n\s*(?:2\.\s*Pontos principais|Propósito|Missão|Visão)\b/i)[0];
  const labels = unique(Array.from(introduction.matchAll(pattern), m => normalize(m[1])).filter(plausibleLabel));
  return labels.length === 1 ? labels[0] : null;
}

export function extractCorporateV2LibraryOptions(
  documents: Pick<OrganizationDocumentForPdi, "id" | "category" | "content_text">[]
): CorporateV2LibraryOptions {
  const jobs = documents.filter((doc) => doc.category === "jobs_roles" && doc.content_text.trim());
  const strategies = documents.filter((doc) => doc.category === "strategy_priorities" && doc.content_text.trim());

  const jobTitles = unique(jobs.flatMap((doc) => [
    ...extractJobRoleRows(doc.content_text),
    ...extractLabeledList(
      doc.content_text,
      /^(?:[-•*]\s*)?(?:cargos? identificados?|cargos? listados?|cargos? existentes?|lista de cargos?|funções identificadas)\s*:\s*(.+)$/i
    )
  ]));
  const departments = unique(jobs.flatMap((doc) => [
    ...extractAreaRows(doc.content_text),
    ...extractLabeledList(
      doc.content_text,
      /^(?:[-•*]\s*)?(?:áreas? identificadas?|departamentos? identificados?|lista de áreas?|lista de departamentos?)\s*:\s*(.+)$/i
    )
  ]));
  const segments = unique(strategies.flatMap((doc) =>
    extractLabeledList(
      doc.content_text,
      /^(?:[-•*]\s*)?(?:segmento de atuação|setor de atuação|segmento empresarial)\s*:\s*(.+)$/i
    )
  ));

  const culture = documents.filter((doc) => doc.category === "culture_values" && doc.content_text.trim());
  let segment = segments.length === 1 ? segments[0] : null;
  let segmentSourceDocumentIds = segments.length === 1 ? strategies.map(doc => doc.id) : [];
  if (segments.length === 0) {
    const positioning = unique(strategies.flatMap(doc => extractPositioning(doc.content_text)));
    if (positioning.length === 1) {
      const matches = culture.flatMap(doc => {
        const label = corroboratedCultureLabel(doc.content_text, positioning[0]);
        return label ? [{ label, id: doc.id }] : [];
      });
      const labels = unique(matches.map(match => match.label));
      segment = labels.length === 1 ? labels[0] : positioning[0];
      segmentSourceDocumentIds = strategies.filter(doc => extractPositioning(doc.content_text).includes(positioning[0])).map(doc => doc.id);
      if (labels.length === 1) segmentSourceDocumentIds.push(...matches.map(match => match.id));
    }
  }
  if (segment) segment = segment.charAt(0).toLocaleUpperCase("pt-BR") + segment.slice(1);
  const needsReview: string[] = [];
  if (!jobs.length) needsReview.push("Documento de Descrição de Cargos e Funções não encontrado.");
  else if (!jobTitles.length) needsReview.push("O sumário de Cargos e Funções não contém uma lista de cargos identificáveis. Revisar a extração do documento original.");
  if (strategies.length && !segment) {
    needsReview.push(segments.length === 0
      ? "Segmento de atuação não identificado no sumário estratégico."
      : "Há mais de um segmento identificado; confirmar o segmento da empresa.");
  }
  if (!strategies.length) needsReview.push("Documento de Estratégia, Metas ou Prioridades não encontrado.");

  return {
    jobTitles,
    departments,
    segment,
    segmentSourceDocumentIds,
    jobsSourceDocumentIds: jobs.map((doc) => doc.id),
    strategySourceDocumentIds: strategies.map((doc) => doc.id),
    needsReview,
  };
}
