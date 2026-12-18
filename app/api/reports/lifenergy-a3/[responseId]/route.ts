/**
 * A3 Canônico: deriva exclusivamente do Relatório V2 arquivado.
 * Sem nova chamada à IA, sem novo cálculo, sem nova cobrança de licença.
 */
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { loadLifenergyV1ReportData } from '@/services/reports/lifenergyV1Data';
import { buildLifenergyA3CanonicalDocx,A3_CANONICAL_TEMPLATE_VERSION } from '@/services/reports/lifenergyA3Canonical';
import {
 V2_REPORT_VERSION,A3_REPORT_VERSION,findArchivedRecord,loadArchivedDocx,
 docxDownload,claimGenerationLock,releaseGenerationLock,archiveGeneratedDocx
} from '@/services/reports/lifenergyReportArchive';
import type { V2EditorialNarrative } from '@/services/reports/lifenergyV2Narrative';
import type { AutomaticFractalRow } from '@/services/mathV2/automaticCodingEngine';
import type { calculateLifenergyV2 } from '@/services/mathV2/core';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
type Context={params:Promise<{responseId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SANDBOX_HOST='rlomawofdcfcvoimasgq.supabase.co';
const PRODUCTION_HOST='sgcycwtdrxutghdnmyle.supabase.co';
const fail=(error:string,status:number)=>NextResponse.json({error},{
 status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
});
type V2Snapshot={
 calculation:ReturnType<typeof calculateLifenergyV2>;
 narrative:V2EditorialNarrative; fractals:AutomaticFractalRow[];
};
function isV2Snapshot(value:unknown):value is V2Snapshot {
 if(!value||typeof value!=='object')return false;
 const v=value as Partial<V2Snapshot>;
 return !!v.calculation&&!!v.narrative&&Array.isArray(v.fractals)&&v.fractals.length>=1;
}
export async function POST(request:Request,context:Context){
 const origin=request.headers.get('origin');
 if(!origin||origin!==new URL(request.url).origin)return fail('Origem não autorizada.',403);
 let supabaseHost='';
 try{supabaseHost=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'').hostname;}catch{}
 if(![SANDBOX_HOST,PRODUCTION_HOST].includes(supabaseHost))return fail('Ambiente indisponível para geração do relatório.',403);
 const {responseId}=await context.params;
 if(!UUID.test(responseId??''))return fail('Identificador inválido.',400);
 try{
  // Mesma autenticação do V2: getUser + verificação de organização.
  const data=await loadLifenergyV1ReportData(responseId);
  if(!['super_admin','organization_admin'].includes(data.profile.role)||
    (data.profile.role!=='super_admin'&&data.profile.organization_id!==data.organization.id))
    return fail('Perfil sem autorização.',403);
  if(!['completed','exported'].includes(data.journey.status))
    return fail('A aplicação não está concluída.',422);
  const admin=createAdminClient();
  const saved=await findArchivedRecord(admin,data.organization.id,responseId,A3_REPORT_VERSION);
  if(saved)return docxDownload(await loadArchivedDocx(admin,saved),saved.file_name||'Relatorio_Executivo_Lifenergy_A3.docx');
  const v2=await findArchivedRecord(admin,data.organization.id,responseId,V2_REPORT_VERSION);
  if(!v2)return fail('Gere primeiro o Relatório Lifenergy.',409);
  if(!isV2Snapshot(v2.generated_content_json))return fail('O relatório armazenado não contém os dados necessários para gerar o documento executivo.',409);
  const locked=await claimGenerationLock(admin,data.organization.id,responseId,A3_REPORT_VERSION);
  if(!locked)return fail('O A3 já está sendo gerado. Tente baixar novamente após a conclusão.',409);
  try{
   const existing=await findArchivedRecord(admin,data.organization.id,responseId,A3_REPORT_VERSION);
   if(existing)return docxDownload(await loadArchivedDocx(admin,existing),existing.file_name||'Relatorio_Executivo_Lifenergy_A3.docx');
   const v2content=v2.generated_content_json;
   const bytes=await buildLifenergyA3CanonicalDocx(data,v2content.fractals,
     v2content.calculation,v2content.narrative);
   const fileName='Relatorio_Executivo_Lifenergy_A3_'+
     String(data.journey.code||'Avaliacao').replace(/[^a-zA-Z0-9_-]/g,'_')+'.docx';
   await archiveGeneratedDocx({
    admin,data,version:A3_REPORT_VERSION,filename:fileName,bytes,
    model:'Lifenergy A3, síntese canônica V2',sourceSnapshot:{v2_report_id:v2.id,v2_version:V2_REPORT_VERSION},
    generatedContent:{schema_version:'lifenergy_a3_v10_aprovado_fiel',source_report_id:v2.id,
     source_report_version:V2_REPORT_VERSION,template_version:A3_CANONICAL_TEMPLATE_VERSION},
    engineVersion:'math_v2_reutilizado',promptVersion:'sem_nova_ia',
    templateVersion:A3_CANONICAL_TEMPLATE_VERSION
   });
   return docxDownload(bytes,fileName);
  }finally{await releaseGenerationLock(admin,responseId,A3_REPORT_VERSION);}
 }catch(e){
  const msg=e instanceof Error?e.message:'Falha inesperada';
  if(msg.includes('não autenticado'))return fail('Faça login.',401);
  if(msg.includes('não tem permissão')||msg.includes('não encontrada'))
    return fail('Aplicação não encontrada ou sem permissão.',404);
  console.error('LIFENERGY_A3_CANONICAL_ERROR',msg.slice(0,180));
  return fail('Não foi possível gerar o Relatório Executivo Lifenergy. Consulte o suporte.',502);
 }
}
