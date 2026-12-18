/**
 * Arquivo canônico imutável para Relatório V2 e Executivo A3.
 * Somente servidor autenticado chama estas funções. Storage privado, sem URL pública.
 */
import { randomUUID, createHash } from 'node:crypto';
import { createAdminClient } from '@/lib/supabaseAdmin';

export const V2_REPORT_VERSION = 'lifenergy_v2_canonico_20261217';
export const A3_REPORT_VERSION = 'lifenergy_a3_canonico_v10_fiel_20261218';
export const REPORT_ARCHIVE_BUCKET = 'lifenergy-report-archives';
type Admin = ReturnType<typeof createAdminClient>;
export type ArchivedRecord = {
 id:string; organization_id:string; journey_response_id:string; report_version:string;
 file_name:string|null; source_snapshot_json:unknown; generated_content_json:unknown;
};
export function docxDownload(bytes:Buffer,fileName:string):Response{
 const safe=fileName.replace(/[^a-zA-Z0-9_.-]/g,'_');
 return new Response(new Uint8Array(bytes),{status:200,headers:{
  'Cache-Control':'private, no-store, max-age=0',
  'X-Content-Type-Options':'nosniff',
  'Content-Type':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'Content-Disposition':'attachment; filename="'+safe+'"; filename*=UTF-8\'\''+encodeURIComponent(fileName),
 }});
}
export async function findArchivedRecord(admin:Admin,organizationId:string,responseId:string,version:string):Promise<ArchivedRecord|null>{
 const {data,error}=await admin.from('generated_reports')
  .select('id,organization_id,journey_response_id,report_version,file_name,source_snapshot_json,generated_content_json')
  .eq('organization_id',organizationId).eq('journey_response_id',responseId)
  .eq('report_version',version).eq('format','docx').eq('status','generated').maybeSingle();
 if(error)throw new Error('Falha ao consultar o arquivo canônico.');
 return data as ArchivedRecord|null;
}
export async function loadArchivedDocx(admin:Admin,record:ArchivedRecord):Promise<Buffer>{
 const c=record.generated_content_json as {archive?:{bucket?:string;path?:string;sha256?:string}}|null;
 if(!c?.archive?.path||c.archive.bucket!==REPORT_ARCHIVE_BUCKET)
  throw new Error('Registro canônico sem documento arquivado. Revisão administrativa necessária.');
 const {data,error}=await admin.storage.from(REPORT_ARCHIVE_BUCKET).download(c.archive.path);
 if(error||!data)throw new Error('Arquivo canônico não localizado no armazenamento privado.');
 const bytes=Buffer.from(await data.arrayBuffer());
 if(c.archive.sha256 && createHash('sha256').update(bytes).digest('hex')!==c.archive.sha256)
  throw new Error('Integridade do documento arquivado não confirmada.');
 return bytes;
}
export async function claimGenerationLock(admin:Admin,organizationId:string,responseId:string,version:string):Promise<boolean>{
 // Recuperação conservadora de locks órfãos após 15 minutos (maior que maxDuration da rota).
 const cutoff=new Date(Date.now()-15*60*1000).toISOString();
 await admin.from('lifenergy_report_generation_locks').delete()
  .eq('journey_response_id',responseId).eq('report_version',version).lt('created_at',cutoff);
 const {error}=await admin.from('lifenergy_report_generation_locks').insert({
  organization_id:organizationId,journey_response_id:responseId,report_version:version,
 });
 if(!error)return true;
 if(error.code==='23505')return false;
 throw new Error('Não foi possível reservar a geração deste relatório.');
}
export async function releaseGenerationLock(admin:Admin,responseId:string,version:string){
 const {error}=await admin.from('lifenergy_report_generation_locks').delete()
  .eq('journey_response_id',responseId).eq('report_version',version);
 if(error)console.error('REPORT_LOCK_RELEASE_FAILED',version,error.code);
}
export async function archiveGeneratedDocx(params:{
 admin:Admin; data:{profile:{id:string};organization:{id:string};journey:{id:string};response:{id:string}};
 version:string; filename:string; bytes:Buffer; model:string;
 sourceSnapshot:unknown; generatedContent:Record<string,unknown>;
 engineVersion:string; promptVersion:string; templateVersion:string;
}):Promise<void>{
 const {admin,data,version,filename,bytes}=params;
 if(!bytes.length)throw new Error('Documento vazio não pode ser arquivado.');
 const path=data.organization.id+'/'+data.response.id+'/'+version+'/'+randomUUID()+'.docx';
 const hash=createHash('sha256').update(bytes).digest('hex');
 const uploaded=await admin.storage.from(REPORT_ARCHIVE_BUCKET).upload(path,bytes,{
  contentType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  upsert:false,cacheControl:'0'
 });
 if(uploaded.error)throw new Error('Não foi possível arquivar o documento original.');
 const {error}=await admin.from('generated_reports').insert({
  organization_id:data.organization.id,journey_id:data.journey.id,journey_response_id:data.response.id,
  report_version:version,format:'docx',status:'generated',generated_by:data.profile.id,
  model:params.model,file_name:filename,engine_version:params.engineVersion,
  prompt_version:params.promptVersion,template_version:params.templateVersion,
  source_snapshot_json:params.sourceSnapshot,
  generated_content_json:{...params.generatedContent,archive:{
    bucket:REPORT_ARCHIVE_BUCKET,path,sha256:hash,bytes:bytes.length
  }}
 });
 if(error){
  await admin.storage.from(REPORT_ARCHIVE_BUCKET).remove([path]);
  throw new Error('Não foi possível registrar o documento no banco.');
 }
}
