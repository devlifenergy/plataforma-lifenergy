/** Experimental — sem link no menu do cliente e sem efeito sobre relatórios. */
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabaseServer';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { AutomaticCodingExperiment } from '@/components/mathV2/AutomaticCodingExperiment';

export const dynamic='force-dynamic';
export default async function AutomaticCodingV2Page(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect('/login');
  const {data:profile,error}=await supabase.from('profiles')
    .select('role,organization_id').eq('auth_user_id',user.id).single();
  if(error||!profile||!['super_admin','organization_admin'].includes(profile.role)||
    (profile.role!=='super_admin'&&!profile.organization_id))redirect('/painel');
  const admin=createAdminClient();
  let query=admin.from('journey_responses').select('id,journey_id,application_date')
    .order('created_at',{ascending:false}).limit(100);
  if(profile.role!=='super_admin')query=query.eq('organization_id',profile.organization_id!);
  const {data,error:responseError}=await query;
  if(responseError)throw new Error('Não foi possível listar as aplicações.');
  const responses=data??[];
  const ids=[...new Set(responses.map(x=>x.journey_id))];
  const codes=new Map<string,string>();
  if(ids.length){
    const {data:journeys,error:journeyError}=await admin.from('journeys').select('id,code').in('id',ids);
    if(journeyError)throw new Error('Não foi possível consultar códigos.');
    for(const j of journeys??[])codes.set(j.id,j.code);
  }
  return <AutomaticCodingExperiment applications={responses.map(r=>({
    id:r.id,code:codes.get(r.journey_id)??'Aplicação',date:r.application_date,
  }))}/>;
}
