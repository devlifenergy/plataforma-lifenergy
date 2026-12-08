-- Lifenergy Digital | Modelo Matemático V2 | Etapa 1 | Sandbox somente
-- Migração ADITIVA: não modifica relatórios, respostas, RLS ou dados existentes.
-- Executar no SQL Editor do projeto lifenergy-sandbox ANTES do patch do formulário.
-- NÃO executar em produção nesta etapa.
BEGIN;
ALTER TABLE public.journey_response_fractals
  ADD COLUMN IF NOT EXISTS response_1_duration_ms integer,
  ADD COLUMN IF NOT EXISTS response_2_duration_ms integer,
  ADD COLUMN IF NOT EXISTS response_3_duration_ms integer,
  ADD COLUMN IF NOT EXISTS timing_capture_version text,
  ADD COLUMN IF NOT EXISTS response_timing_metadata jsonb;

DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='jrf_v2_time_1_positive') THEN
  ALTER TABLE public.journey_response_fractals ADD CONSTRAINT jrf_v2_time_1_positive CHECK (response_1_duration_ms IS NULL OR response_1_duration_ms BETWEEN 1 AND 86400000);
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='jrf_v2_time_2_positive') THEN
  ALTER TABLE public.journey_response_fractals ADD CONSTRAINT jrf_v2_time_2_positive CHECK (response_2_duration_ms IS NULL OR response_2_duration_ms BETWEEN 1 AND 86400000);
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='jrf_v2_time_3_positive') THEN
  ALTER TABLE public.journey_response_fractals ADD CONSTRAINT jrf_v2_time_3_positive CHECK (response_3_duration_ms IS NULL OR response_3_duration_ms BETWEEN 1 AND 86400000);
 END IF;
END $$;
COMMENT ON COLUMN public.journey_response_fractals.response_1_duration_ms IS 'Etapa V2: tempo acumulado de foco no campo Resposta 1 (milissegundos), informado pelo navegador. NULL = não medido.';
COMMENT ON COLUMN public.journey_response_fractals.response_2_duration_ms IS 'Etapa V2: tempo acumulado de foco no campo Resposta 2 (milissegundos). NULL = não medido.';
COMMENT ON COLUMN public.journey_response_fractals.response_3_duration_ms IS 'Etapa V2: tempo acumulado de foco no campo Resposta 3 (milissegundos). NULL = não medido.';
COMMENT ON COLUMN public.journey_response_fractals.timing_capture_version IS 'Instrumentação: focus_elapsed_v1; não equivale a keystroke timing.';
COMMENT ON COLUMN public.journey_response_fractals.response_timing_metadata IS 'Metadados de qualidade temporal sem conteúdo de digitação; sujeitos a auditoria.';
COMMIT;
-- Validação de leitura após executar:
SELECT column_name,data_type FROM information_schema.columns
 WHERE table_schema='public' AND table_name='journey_response_fractals'
 AND column_name IN ('response_1_duration_ms','response_2_duration_ms','response_3_duration_ms','timing_capture_version','response_timing_metadata')
 ORDER BY column_name;
