-- Migration executada apenas no Supabase Sandbox.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('lifenergy-report-archives','lifenergy-report-archives',false,20971520,
 ARRAY['application/vnd.openxmlformats-officedocument.wordprocessingml.document']::text[])
on conflict (id) do nothing;
create table if not exists public.lifenergy_report_generation_locks (
 organization_id uuid not null references public.organizations(id) on delete cascade,
 journey_response_id uuid not null references public.journey_responses(id) on delete cascade,
 report_version text not null, created_at timestamptz not null default now(),
 primary key (journey_response_id,report_version)
);
alter table public.lifenergy_report_generation_locks enable row level security;
revoke all on public.lifenergy_report_generation_locks from anon,authenticated;
