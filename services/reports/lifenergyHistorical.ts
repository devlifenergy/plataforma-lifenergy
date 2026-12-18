/**
 * Identificação segura de documentos históricos Lifenergy.
 * A geração contemporânea (V2/A3) nunca substitui estas versões.
 * Este módulo não chama IA, não consome licenças e não altera relatórios.
 */
import type { LifenergyV1ReportData, LifenergyV1GeneratedContent } from './lifenergyV1Types';
import type { RelatorioCanonico } from './canonico/canonicalTypes';

export type LegacyReportRecord = {
  id: string;
  organization_id: string;
  journey_response_id: string;
  report_version: string;
  created_at: string;
  file_name: string | null;
  source_snapshot_json: unknown;
  generated_content_json: unknown;
};

export function isHistoricalLifenergyVersion(version:unknown):version is string {
  return typeof version==='string' && /^lifenergy_(?:v1_|relacional_|relatorio_|schema_)/.test(version);
}
export function isLegacyV1Content(value:unknown): value is LifenergyV1GeneratedContent {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const c=value as Partial<LifenergyV1GeneratedContent>;
  return Array.isArray(c.fractal_analyses)&&Array.isArray(c.atributos_percentuais)&&
    typeof c.sintese_padroes==='string'&&typeof c.recomendacoes_habilidades==='string'&&
    typeof c.leitura_metrica==='string';
}
export function isLegacyCanonicalContent(value:unknown): value is RelatorioCanonico {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const c=value as Partial<RelatorioCanonico>;
  return !!c.identificacao&&!!c.registro_aplicacao&&Array.isArray(c.fractais)&&
    !!c.calculo_atributos&&Array.isArray(c.padroes_psicologicos)&&
    typeof c.sintese_resultados==='string'&&typeof c.recomendacoes==='string';
}
export function isLegacySnapshot(value:unknown):value is LifenergyV1ReportData {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const s=value as Partial<LifenergyV1ReportData>;
  return typeof s.response?.id==='string'&&typeof s.organization?.id==='string'&&
    Array.isArray(s.fractals)&&typeof s.response?.full_name==='string';
}
export function pickHistoricalReport(
  rows:readonly LegacyReportRecord[],
  organizationId:string,responseId:string
):LegacyReportRecord|null {
  const valid=rows.filter(row=>
    row.organization_id===organizationId && row.journey_response_id===responseId &&
    isHistoricalLifenergyVersion(row.report_version) &&
    isLegacySnapshot(row.source_snapshot_json) &&
    row.source_snapshot_json.organization.id===organizationId &&
    row.source_snapshot_json.response.id===responseId &&
    (isLegacyV1Content(row.generated_content_json) || isLegacyCanonicalContent(row.generated_content_json))
  );
  // Prioriza a versão histórica emitida por último, com desempate determinístico.
  valid.sort((a,b)=>{
    const created=Date.parse(b.created_at)-Date.parse(a.created_at);
    return Number.isFinite(created)&&created!==0?created:b.id.localeCompare(a.id);
  });
  return valid[0]??null;
}
