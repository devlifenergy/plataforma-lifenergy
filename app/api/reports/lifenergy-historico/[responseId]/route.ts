/**
 * Recuperação histórica (somente leitura do registro original).
 * Formatos antigos guardavam snapshot + narrativa, mas não os bytes DOCX.
 * Primeira recuperação materializa o Word a partir desses dados preservados,
 * arquiva uma cópia privada imutável e downloads seguintes retornam os mesmos bytes.
 * Nunca usa IA, recalcula métricas, registra consumo ou altera generated_reports.
 */
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { loadLifenergyV1ReportData } from '@/services/reports/lifenergyV1Data';
import { buildLifenergyReportFileName,buildLifenergyV1Docx } from '@/services/reports/lifenergyV1Docx';
import { buildCanonicalDocx } from '@/services/reports/canonico/canonicalDocx';
import {
 pickHistoricalReport,isLegacyCanonicalContent,isLegacyV1Content
} from '@/services/reports/lifenergyHistorical';
import type { LegacyReportRecord } from '@/services/reports/lifenergyHistorical';
import { REPORT_ARCHIVE_BUCKET,docxDownload } from '@/services/reports/lifenergyReportArchive';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
type Context={params:Promise<{responseId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail=(error:string,status:number)=>NextResponse.json({error},{
 status,headers:{'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff'}
});
function isNotFound(error:{message?:string;statusCode?:string|number}|null):boolean {
 return !!error&&(String(error.statusCode)==='404'||/object not found|not found|NoSuchKey/i.test(error.message??''));
}
function isConflict(error:{message?:string;statusCode?:string|number}|null):boolean {
 return !!error&&(String(error.statusCode)==='409'||/already exists|duplicate|conflict/i.test(error.message??''));
}
export async function GET(_request:Request,context:Context){
 const {responseId}=await context.params;
 if(!UUID.test(responseId??''))return fail('Identificador de aplicação inválido.',400);
 try{
  // Autenticação real; o UUID é apenas localizador, jamais autorização.
  const current=await loadLifenergyV1ReportData(responseId);
  if(!['super_admin','organization_admin'].includes(current.profile.role) ||
    (current.profile.role!=='super_admin'&&current.profile.organization_id!==current.organization.id))
    return fail('Perfil sem autorização.',403);
  if(!['completed','exported'].includes(current.journey.status))
    return fail('A aplicação não está concluída.',422);
  const admin=createAdminClient();
  const {data,error}=await admin.from('generated_reports')
    .select('id,organization_id,journey_response_id,report_version,created_at,file_name,source_snapshot_json,generated_content_json')
    .eq('organization_id',current.organization.id).eq('journey_response_id',responseId)
    .eq('status','generated').eq('format','docx')
    .order('created_at',{ascending:false}).limit(50);
  if(error)throw new Error('Falha ao consultar os documentos históricos.');
  const saved=pickHistoricalReport((data??[]) as LegacyReportRecord[],current.organization.id,responseId);
  if(!saved)return fail('Relatório histórico não localizado ou incompatível. Contate o suporte.',404);
  const snapshot=saved.source_snapshot_json;
  const originalContent=saved.generated_content_json;
  if(!snapshot||typeof snapshot!=='object')throw new Error('Snapshot histórico indisponível.');
  const fileName=buildLifenergyReportFileName(snapshot as typeof current);
  // Path determinístico exclusivo ao registro original, sem sobrescrever nada.
  const path=current.organization.id+'/'+responseId+'/historico/'+saved.id+'.docx';
  const storage=admin.storage.from(REPORT_ARCHIVE_BUCKET);
  const cached=await storage.download(path);
  if(cached.data){
   const bytes=Buffer.from(await cached.data.arrayBuffer());
   if(!bytes.length)throw new Error('Arquivo histórico vazio.');
   return docxDownload(bytes,fileName);
  }
  if(!isNotFound(cached.error))throw new Error('Falha ao recuperar arquivo histórico privado.');
  const bytes=isLegacyCanonicalContent(originalContent)
    ? buildCanonicalDocx(snapshot as typeof current,originalContent)
    : isLegacyV1Content(originalContent)
      ? buildLifenergyV1Docx(snapshot as typeof current,originalContent)
      : null;
  if(!bytes||!bytes.length)throw new Error('Conteúdo histórico incompatível.');
  const upload=await storage.upload(path,bytes,{
    contentType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    cacheControl:'0',upsert:false
  });
  if(upload.error){
   // Duas solicitações simultâneas: prevalece o primeiro arquivo arquivado.
   if(!isConflict(upload.error))throw new Error('Falha ao preservar o documento histórico.');
   const winner=await storage.download(path);
   if(winner.error||!winner.data)throw new Error('Arquivo histórico não localizado após geração concorrente.');
   const recorded=Buffer.from(await winner.data.arrayBuffer());
   if(!recorded.length)throw new Error('Arquivo histórico vazio.');
   return docxDownload(recorded,fileName);
  }
  return docxDownload(bytes,fileName);
 }catch(err){
  const message=err instanceof Error?err.message:'Falha ao recuperar o relatório histórico.';
  if(message.includes('não autenticado'))return fail('Faça login para baixar o relatório.',401);
  if(message.includes('não tem permissão')||message.includes('não encontrada')||
    message.includes('não encontrado'))return fail('Relatório não localizado ou sem permissão.',404);
  console.error('LIFENERGY_HISTORICAL_DOWNLOAD_FAILED',message.slice(0,160));
  return fail('Não foi possível recuperar este relatório. Contate o suporte.',502);
 }
}
