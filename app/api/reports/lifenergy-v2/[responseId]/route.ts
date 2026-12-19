/**
 * Relatório Lifenergy V2 no fluxo autenticado existente.
 * NÃO libera acesso público. Salva uma única versão canônica V2 e preserva V1.
 * Cálculo matemático: serviços originais mathV2/core e automaticCodingEngine.
 * Chamada OpenAI: classificador existente, exclusivamente servidor.
 * Restrição de ambiente: somente projetos Supabase homologados (Sandbox e Produção).
 */
import { NextResponse } from 'next/server';
import { assertLicenseAvailable } from '@/services/licensing/licenseGuard';
import {
 V2_REPORT_VERSION,findArchivedRecord,loadArchivedDocx,docxDownload,
 claimGenerationLock,releaseGenerationLock,archiveGeneratedDocx
} from '@/services/reports/lifenergyReportArchive';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { loadLifenergyV1ReportData } from '@/services/reports/lifenergyV1Data';
import { classifyFormAutomatically } from '@/services/mathV2/automaticCodingOpenAI';
import { prepareAutomaticExperimentalV2 } from '@/services/mathV2/automaticCodingEngine';
import { buildRegisteredCodingBatch } from '@/services/mathV2/registeredCodingSource';
import { resolveApproved29Codings, overlayApproved29 } from '@/services/mathV2/approved29Lookup';
import type { RegisteredCodingRow } from '@/services/mathV2/registeredCodingSource';
import { auditMeasuredTiming } from '@/services/mathV2/realTimingAudit';
import { resolveAppliedFractal, auditFractalMatrix } from '@/services/mathV2/matrixAdapter';
import type { AutomaticFractalRow } from '@/services/mathV2/automaticCodingEngine';
import { buildLifenergyV2ReportFileName } from '@/services/reports/lifenergyV1Docx';
import { generateLifenergyV2Narrative } from '@/services/reports/lifenergyV2Narrative';
import { renderLifenergyV2Charts } from '@/services/reports/lifenergyV2Charts';
import { buildLifenergyV2EditorialDocx } from '@/services/reports/lifenergyV2Editorial';
import { reconcileAutomaticEvidence } from '@/services/mathV2/evidenceReconciliation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Context = { params: Promise<{responseId:string}> };
const SANDBOX_HOST = 'rlomawofdcfcvoimasgq.supabase.co';
const PRODUCTION_HOST = 'sgcycwtdrxutghdnmyle.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headersNoStore = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' };
function fail(error:string,status:number){return NextResponse.json({error},{status,headers:headersNoStore});}
function filenameHeader(fileName:string){
  const fallback=fileName.replace(/[^a-zA-Z0-9_.-]/g,'_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}


// Tradução de ocorrências do validador para diagnóstico seguro.
// Não expõe respostas, justificativas, IDs pessoais ou a saída bruta da OpenAI.
const V2_ISSUE_LABELS: Record<string,string> = {
  UNCERTAIN: 'classificação ambígua',
  CONFIDENCE_LOW: 'confiança insuficiente',
  EVIDENCE_NOT_GROUNDED: 'evidência não localizada no formulário',
  RATIONALE_INVALID: 'fundamentação incompleta',
  POINT_INVALID: 'ponto de conexão inválido',
  DECISION_MISSING: 'resposta sem classificação',
  DECISION_EXTRA: 'classificação fora da aplicação',
  DECISION_DUPLICATED: 'classificação duplicada',
  CARDINALITY_INVALID: 'quantidade de classificações incorreta',
  SCHEMA_INVALID: 'formato da classificação inválido',
  CATALOG_INVALID: 'matriz de pontos inconsistente',
  TIMING_INVALID: 'tempos de resposta inválidos',
  FRACTAL_INVALID: 'fractal não localizado na matriz',
  SOURCE_ID_MISSING: 'referência da aplicação ausente',
};
function safeV2IssueSummary(issues: readonly {code:string;key:string|null}[]): string {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const issue of issues) {
    const code = Object.prototype.hasOwnProperty.call(V2_ISSUE_LABELS,issue.code)
      ? issue.code : 'OTHER';
    const location = typeof issue.key==='string' && /^[1-3]:[1-3]$/.test(issue.key)
      ? 'Fractal '+issue.key[0]+', resposta '+issue.key[2] : 'Geral';
    const entry = location+': '+(V2_ISSUE_LABELS[code]??'verificação de codificação não atendida')+' ['+code+']';
    if (!seen.has(entry)) {seen.add(entry);lines.push(entry);}
  }
  const preview = lines.slice(0,5).join('; ');
  return preview+(lines.length>5?'; e mais '+(lines.length-5)+' ocorrência(s)':'');
}

export async function POST(request:Request, context:Context){
  // Proteção contra disparo cross-site com cookies; sem token/UUID como autorização.
  const origin=request.headers.get('origin');
  if(!origin || origin !== new URL(request.url).origin) return fail('Origem da requisição não autorizada.',403);

  let supabaseHost='';
  try { supabaseHost=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'').hostname; } catch {}
  if(![SANDBOX_HOST,PRODUCTION_HOST].includes(supabaseHost)){
    return fail('Geração de relatório indisponível neste ambiente.',403);
  }

  const {responseId}=await context.params;
  if(!UUID.test(responseId??'')) return fail('Identificador de aplicação inválido.',400);

  try {
    // Esta é a MESMA rotina de autenticação e segregação por organização do relatório V1.
    // getUser() valida a sessão antes de qualquer leitura de resposta pelo serviço administrativo.
    const data=await loadLifenergyV1ReportData(responseId);
    if(!['super_admin','organization_admin'].includes(data.profile.role) ||
      (data.profile.role!=='super_admin' && data.profile.organization_id!==data.organization.id)){
      return fail('Perfil sem autorização para gerar relatório.',403);
    }
    if(!['completed','exported'].includes(data.journey.status)){
      return fail('A aplicação precisa estar concluída para gerar o relatório.',422);
    }

    const admin=createAdminClient();
    const existing=await findArchivedRecord(admin,data.organization.id,responseId,V2_REPORT_VERSION);
    if(existing)return docxDownload(await loadArchivedDocx(admin,existing),existing.file_name||'Relatorio_Lifenergy.docx');
    await assertLicenseAvailable({organizationId:data.organization.id,kind:'individual_report',responseId});
    const locked=await claimGenerationLock(admin,data.organization.id,responseId,V2_REPORT_VERSION);
    if(!locked)return fail('O relatório já está sendo gerado. Aguarde o término e tente baixar novamente.',409);
    try {
    // Reconsulta após adquirir o lock: uma geração concluída nunca é sobrescrita.
    const afterLock=await findArchivedRecord(admin,data.organization.id,responseId,V2_REPORT_VERSION);
    if(afterLock)return docxDownload(await loadArchivedDocx(admin,afterLock),afterLock.file_name||'Relatorio_Lifenergy.docx');
    const {data:raw,error}=await admin.from('journey_response_fractals')
      .select('position,vortex,connection_point,fractal_code,presented_activity,response_1,response_2,response_3,justification_1,justification_2,justification_3,hierarchy_1,hierarchy_2,hierarchy_3,response_1_duration_ms,response_2_duration_ms,response_3_duration_ms,timing_capture_version,response_timing_metadata')
      .eq('journey_response_id',responseId).order('position',{ascending:true});
    if(error) throw new Error('Falha ao carregar os fractais da aplicação autorizada.');
    const rows=(raw??[]) as AutomaticFractalRow[];
    if(rows.length<1||rows.length>3) return fail('Esta aplicação não possui 1 a 3 fractais estruturados.',422);
    if(!auditFractalMatrix().ready) return fail('A matriz oficial de fractais precisa ser verificada antes do cálculo do relatório.',422);
    for(const row of rows){
      if(![1,2,3].includes(row.position) ||
        [row.response_1,row.response_2,row.response_3,row.justification_1,row.justification_2,row.justification_3]
          .some(v=>typeof v!=='string'||!v.trim()||v.length>10000)){
        return fail('A aplicação contém uma resposta ou justificativa inválida para a geração do relatório.',422);
      }
      try{resolveAppliedFractal(row.vortex??'',row.connection_point??'',row.fractal_code??'');}
      catch{return fail('Fractal aplicado não localizado na matriz oficial.',422);}
    }
    // Pré-auditoria evita qualquer cobrança da OpenAI para respostas sem tempos reais.
    const preflight=auditMeasuredTiming(rows);
    if(!preflight.canAnalyzeMeasuredTiming){
      return fail('Relatório indisponível: esta aplicação não possui tempos reais íntegros para todas as respostas. Verifique a integridade dos tempos medidos.',422);
    }

    // Respeita a codificacao ja gravada nesta aplicacao autenticada.
    // 'submitted' indica codificacao submetida, NAO revisada formalmente.
    const {data:registered,error:registeredError}=await admin.from('lifenergy_v2_codings')
      .select('fractal_position,response_order,principal,secondary,rationale,confidence,status,codebook_version')
      .eq('organization_id',data.organization.id)
      .eq('journey_response_id',responseId)
      .order('fractal_position',{ascending:true})
      .order('response_order',{ascending:true});
    if(registeredError) throw new Error('REGISTERED_CODING_READ_FAILED');
    const registeredRows=(registered??[]) as RegisteredCodingRow[];
    let registeredBatch:ReturnType<typeof buildRegisteredCodingBatch>=null;
    try { registeredBatch=buildRegisteredCodingBatch(rows,registeredRows); }
    catch { return fail('Codificacoes registradas incompletas ou inconsistentes. Relatorio nao emitido.',422); }
    // PRIORIDADE CANÔNICA: jornada histórica → fractal+texto aprovado →
    // codificação registrada → OpenAI apenas para pontos ainda desconhecidos.
    // Nunca inferir o secundário a partir de semelhança de palavras.
    const approved=resolveApproved29Codings(rows,String(data.journey.code??''));
    if(registeredBatch&&approved.matched){
      for(const fixed of approved.decisions){
        const stored=registeredRows.find(c=>c.fractal_position===fixed.fractalPosition &&
          c.response_order===fixed.responseOrder);
        if(stored && ['approved','reviewed'].includes(stored.status) &&
          (stored.principal!==fixed.principal||(stored.secondary??null)!==(fixed.secondary??null))){
          return fail('Conflito entre codificação revisada da aplicação e base histórica. Revisão metodológica necessária.',422);
        }
      }
    }
    const knownAll=approved.matched===rows.length*3;
    const coded=registeredBatch
      ? {classification:overlayApproved29(registeredBatch,approved),model:'codificacao_registrada_com_historico'}
      : knownAll
        ? {classification:{schemaVersion:approved.schemaVersion,decisions:approved.decisions},
            model:'codificacao_historica_aprovada_'+String(approved.caseId||'resposta')}
        : await classifyFormAutomatically(rows,approved.decisions);
    const classification=approved.matched
      ? overlayApproved29(coded.classification,approved)
      : coded.classification;
    const model=coded.model;
    const historicalAdjusted=!!registeredBatch&&approved.decisions.some(d=>{
      const source=registeredRows.find(c=>
        c.fractal_position===d.fractalPosition&&c.response_order===d.responseOrder);
      return !!source&&(source.principal!==d.principal||
        (source.secondary??null)!==(d.secondary??null));
    });
    const hasCalibrationAdjustment=!!registeredBatch &&
      registeredBatch.decisions.some(d=>{
        const original=registeredRows.find(c=>
          c.fractal_position===d.fractalPosition&&c.response_order===d.responseOrder);
        return original?.principal!==d.principal || (original?.secondary??null)!==d.secondary;
      });
    const codingOrigin:'historical_approved'|'historical_partial'|'registered'|
      'registered_adjusted'|'automatic'=approved.matched
        ? (knownAll?'historical_approved':'historical_partial')
        : hasCalibrationAdjustment?'registered_adjusted':
          registeredBatch?'registered':'automatic';
    // Evidência de alteração na origem: se diferiu de registro submetido,
    // preservar o original e registrar a fonte na etiqueta metodológica.
    const originDetail=historicalAdjusted?'; codificação histórica sobrepôs registro submetido':'';
    // Evidência textual da IA: substituir paráfrase apenas quando a citação
    // literal puder ser localizada no formulário, sem mudar os códigos.
    // Os registros já revisados e as referências homologadas permanecem intactos.
    const evidenceCheck=(!registeredBatch&&!knownAll)
      ? reconcileAutomaticEvidence(rows,classification,approved.keys)
      : {classification,repairedKeys:[] as string[]};
    const prepared=prepareAutomaticExperimentalV2(
      rows,evidenceCheck.classification,responseId,approved.keys);
    if(prepared.status!=='experimental_calculated_not_validated_for_reports' || !prepared.result){
      // Mantemos o bloqueio; informar apenas código/posição, sem dados pessoais.
      const summary = safeV2IssueSummary(prepared.issues);
      return fail('A análise das respostas não passou na validação: '+summary+
        '. Nenhum relatório foi emitido. Revise a aplicação antes de tentar novamente.',422);
    }

    // A IA redige interpretação, nunca calcula ou altera números.
    // Os seis gráficos e todos os indicadores vêm exclusivamente do motor V2.
    const {narrative,model:editorialModel}=await generateLifenergyV2Narrative(
      data,rows,prepared.result,prepared.automaticGate,knownAll?approved.caseId:null);
    const charts=await renderLifenergyV2Charts(rows,prepared.result,narrative);
    const docx=buildLifenergyV2EditorialDocx(
      data,rows,prepared.result,prepared.automaticGate,narrative,charts,
      model+originDetail+' / '+editorialModel,codingOrigin);
    const filename=buildLifenergyV2ReportFileName(data);
    await archiveGeneratedDocx({
      admin,data,version:V2_REPORT_VERSION,filename,bytes:docx,model:editorialModel,
      sourceSnapshot:{response_id:responseId,journey_code:data.journey.code,application_date:data.response.application_date},
      generatedContent:{
        schema_version:'lifenergy_v2_report_canonical_v1',calculation:prepared.result,
        narrative,fractals:rows,coding_origin:codingOrigin,classification_model:model,
        editorial_model:editorialModel,
        evidence_reconciliation_keys:evidenceCheck.repairedKeys
      },
      engineVersion:'math_v2',promptVersion:'lifenergy_v2_editorial_v4',
      templateVersion:'lifenergy_v2_canonical_20261217'
    });
    return docxDownload(docx,filename);
    } finally {
      await releaseGenerationLock(admin,responseId,V2_REPORT_VERSION);
    }
  } catch (e) {
    const msg=e instanceof Error?e.message:'Falha inesperada.';
    if(msg.includes('não autenticado')) return fail('Faça login para gerar o relatório.',401);
    if(msg.includes('não tem permissão')) return fail('Aplicação não encontrada ou sem permissão.',404);
    if(msg.includes('não encontrada')||msg.includes('não encontrado'))return fail('Aplicação não encontrada ou sem permissão.',404);
    console.error('LIFENERGY_V2_REPORT_FAILURE',msg.slice(0,240));
    // Não enviar textos pessoais, respostas ou erros da API OpenAI ao navegador.
    return fail('Não foi possível gerar o relatório. Verifique os registros do servidor.',502);
  }
}
