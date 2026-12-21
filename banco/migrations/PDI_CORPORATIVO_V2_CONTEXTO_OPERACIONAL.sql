-- Lifenergy Digital / Sandbox
-- PDI Corporativo V2: extensão ADITIVA do contexto operacional.
-- NÃO cria acompanhamento, retroalimentação ou altera relatórios.
-- Executar exclusivamente no Supabase Sandbox após revisão.
alter table public.pdi_contexts
  add column if not exists functional_level text,
  add column if not exists responsibilities text,
  add column if not exists strategic_delivery text,
  add column if not exists current_indicators text,
  add column if not exists resources_and_support text,
  add column if not exists lifenergy_responsible_name text,
  add column if not exists pdi_start_date date;

-- Os campos existentes são mantidos para leitura dos PDIs anteriores:
-- current_job_title, current_area, current_challenges, manager_name.
-- A empresa e o segmento não serão duplicados no formulário.
-- A extração de cargos/áreas consulta organization_documents por organização.

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pdi_contexts_functional_level_v2_check'
      and conrelid = 'public.pdi_contexts'::regclass
  ) then
    alter table public.pdi_contexts
    add constraint pdi_contexts_functional_level_v2_check
    check (functional_level is null or functional_level in (
      'Operacional',
      'Técnico ou analítico',
      'Supervisão',
      'Coordenação',
      'Gerência',
      'Diretoria',
      'Presidência'
    ));
  end if;
end $$;

comment on column public.pdi_contexts.strategic_delivery is
  'PDI V2: entrega estratégica esperada informada pelo gestor; não é resultado verificado.';
comment on column public.pdi_contexts.pdi_start_date is
  'PDI V2: data prospectiva de início, preenchida na formalização; não inicia acompanhamento.';
