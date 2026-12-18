-- Release 1.5.26 | Produção | Migração exclusivamente aditiva.
-- Executar SOMENTE após inspeção do schema de Produção e backup confirmado.
-- Arquivos históricos e licenças existentes permanecem intocados.
alter table public.journey_response_fractals
 add column if not exists response_1_duration_ms integer,
 add column if not exists response_2_duration_ms integer,
 add column if not exists response_3_duration_ms integer,
 add column if not exists timing_capture_version text,
 add column if not exists response_timing_metadata jsonb;
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.journey_response_fractals'::regclass and conname='jrf_v2_time_1_positive') then
  alter table public.journey_response_fractals add constraint jrf_v2_time_1_positive check(response_1_duration_ms is null or response_1_duration_ms between 1 and 86400000);
 end if;
 if not exists(select 1 from pg_constraint where conrelid='public.journey_response_fractals'::regclass and conname='jrf_v2_time_2_positive') then
  alter table public.journey_response_fractals add constraint jrf_v2_time_2_positive check(response_2_duration_ms is null or response_2_duration_ms between 1 and 86400000);
 end if;
 if not exists(select 1 from pg_constraint where conrelid='public.journey_response_fractals'::regclass and conname='jrf_v2_time_3_positive') then
  alter table public.journey_response_fractals add constraint jrf_v2_time_3_positive check(response_3_duration_ms is null or response_3_duration_ms between 1 and 86400000);
 end if;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('lifenergy-report-archives','lifenergy-report-archives',false,20971520,
 array['application/vnd.openxmlformats-officedocument.wordprocessingml.document']::text[])
on conflict(id) do nothing;
create table if not exists public.lifenergy_report_generation_locks(
 organization_id uuid not null references public.organizations(id) on delete cascade,
 journey_response_id uuid not null references public.journey_responses(id) on delete cascade,
 report_version text not null,
 created_at timestamptz not null default now(),
 primary key(journey_response_id,report_version)
);
alter table public.lifenergy_report_generation_locks enable row level security;
revoke all on public.lifenergy_report_generation_locks from anon,authenticated;
-- Tabela de codificações não é exigida para gerar relatórios históricos já arquivados;
-- sua estrutura deverá ser confirmada em Produção antes de habilitar novas gerações.
