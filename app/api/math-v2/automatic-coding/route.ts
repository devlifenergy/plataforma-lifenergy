/** Sandbox apenas. POST com consentimento explícito do usuário interno.
 * Não grava classificações, não publica laudos, não acessa produção real.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabaseServer';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { classifyFormAutomatically } from '@/services/mathV2/automaticCodingOpenAI';
import { prepareAutomaticExperimentalV2 } from '@/services/mathV2/automaticCodingEngine';
import type { AutomaticFractalRow } from '@/services/mathV2/automaticCodingEngine';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const SANDBOX_HOST='rlomawofdcfcvoimasgq.supabase.co';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const noStore={ 'Cache-Control':'no-store' };
function fail(message:string,status:number){return NextResponse.json({error:message},{status,headers:noStore});}

export async function POST(request:Request){
  const origin=request.headers.get('origin');
  if(!origin||origin!==new URL(request.url).origin) return fail('Origem não autorizada.',403);
  let supabaseHost='';
  try{supabaseHost=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||'').hostname;}catch{}
  if(supabaseHost!==SANDBOX_HOST||process.env.LIFENERGY_V2_AUTOMATIC_ENABLED!=='1'){
    return fail('Experimento automático desabilitado ou fora do Supabase Sandbox.',403);
  }
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)return fail('Autenticação necessária.',401);
  const {data:profile,error:profileError}=await supabase.from('profiles')
    .select('role,organization_id').eq('auth_user_id',user.id).single();
  if(profileError||!profile||!['super_admin','organization_admin'].includes(profile.role)||
     (profile.role!=='super_admin'&&!profile.organization_id))return fail('Perfil não autorizado.',403);
  let body:any;
  try{body=await request.json();}catch{return fail('JSON inválido.',400);}
  const responseId=typeof body?.responseId==='string'?body.responseId.trim():'';
  if(!UUID.test(responseId))return fail('Identificador da aplicação inválido.',400);
  const admin=createAdminClient();
  let responseQuery=admin.from('journey_responses').select('id,organization_id').eq('id',responseId);
  if(profile.role!=='super_admin')responseQuery=responseQuery.eq('organization_id',profile.organization_id!);
  const {data:source,error:sourceError}=await responseQuery.maybeSingle();
  if(sourceError)return fail('Falha na consulta autorizada.',500);
  if(!source)return fail('Aplicação não encontrada ou não autorizada.',404);
  const {data,error}=await admin.from('journey_response_fractals')
    .select('position,vortex,connection_point,fractal_code,presented_activity,response_1,response_2,response_3,justification_1,justification_2,justification_3,hierarchy_1,hierarchy_2,hierarchy_3,response_1_duration_ms,response_2_duration_ms,response_3_duration_ms,timing_capture_version,response_timing_metadata')
    .eq('journey_response_id',responseId).order('position',{ascending:true});
  if(error)return fail('Falha ao recuperar fractais autorizados.',500);
  const rows=(data||[]) as AutomaticFractalRow[];
  if(rows.length<1||rows.length>3)return fail('Aplicação sem 1 a 3 fractais estruturados.',422);
  // Pré-auditoria evita custo de IA em fontes sem textos/identificadores básicos.
  if(rows.some(row=>![1,2,3].includes(row.position)||!row.fractal_code||!row.connection_point||
    [row.response_1,row.response_2,row.response_3,row.justification_1,row.justification_2,row.justification_3]
      .some(value=>typeof value!=='string'||!value.trim()||value.length>10000))){
    return fail('Formulário incompleto ou incompatível. Nenhuma classificação solicitada.',422);
  }
  try{
    const {classification,model,usage}=await classifyFormAutomatically(rows);
    const output=prepareAutomaticExperimentalV2(rows,classification,responseId);
    return NextResponse.json({model,usage,...output,notice:'Resultados experimentais. Sem valor de laudo e sem gravação no Supabase.'},{headers:noStore});
  }catch(e){
    // Não retornar mensagens de serviço com detalhes sensíveis nem conteúdo de respostas.
    const msg=e instanceof Error?e.message:'Falha não identificada.';
    const safeMessage=msg.startsWith('OPENAI_')||msg.startsWith('Configure ')||msg.startsWith('Resposta incompleta')
      ?msg:'A classificação automática não pôde ser concluída. Consulte o terminal do servidor.';
    console.error('AUTO_V2_EXPERIMENT_ERROR',String(msg).slice(0,280));
    return fail(safeMessage,502);
  }
}
