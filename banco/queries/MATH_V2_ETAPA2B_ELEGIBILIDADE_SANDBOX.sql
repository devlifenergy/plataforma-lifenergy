-- Lifenergy Digital | Modelo Matemático V2 | Etapa 2B
-- APENAS CONSULTA DE LEITURA no projeto lifenergy-sandbox (rlomawofdcfcvoimasgq).
-- Não retorna texto, justificativas, e-mail, CPF, nomes, tokens ou UUIDs.
-- NÃO contém INSERT / UPDATE / DELETE e NÃO cria colunas/tabelas.
WITH per_application AS (
  SELECT journey_response_id,
         COUNT(*) AS fractals,
         COUNT(DISTINCT position) AS distinct_positions,
         COUNT(*) FILTER (
           WHERE timing_capture_version = 'focus_elapsed_v1'
             AND response_timing_metadata->>'capture' = 'client_focus_time'
             AND response_1_duration_ms BETWEEN 1 AND 86400000
             AND response_2_duration_ms BETWEEN 1 AND 86400000
             AND response_3_duration_ms BETWEEN 1 AND 86400000
             AND hierarchy_1 IN (1,2,3) AND hierarchy_2 IN (1,2,3) AND hierarchy_3 IN (1,2,3)
             AND hierarchy_1 <> hierarchy_2 AND hierarchy_1 <> hierarchy_3 AND hierarchy_2 <> hierarchy_3
             AND (response_timing_metadata->'first'->>'interrupted') = 'false'
             AND (response_timing_metadata->'second'->>'interrupted') = 'false'
             AND (response_timing_metadata->'third'->>'interrupted') = 'false'
         ) AS valid_timing_fractals,
         COUNT(*) FILTER (WHERE timing_capture_version = 'focus_elapsed_v1') AS instrumented_fractals
  FROM public.journey_response_fractals
  GROUP BY journey_response_id
)
SELECT COUNT(*) AS total_applications,
       COUNT(*) FILTER (WHERE instrumented_fractals > 0) AS applications_with_instrumentation,
       COUNT(*) FILTER (
         WHERE fractals BETWEEN 1 AND 3 AND distinct_positions = fractals
           AND valid_timing_fractals = fractals
       ) AS structurally_eligible_for_supervised_coding,
       SUM(instrumented_fractals) AS instrumented_fractal_rows
FROM per_application;
