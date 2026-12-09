-- Lifenergy Digital — V2 Etapa 2A — auditoria agregada e somente de leitura.
-- Executar EXCLUSIVAMENTE no Supabase lifenergy-sandbox.
-- Não expõe nome, CPF, email, respostas, justificativas ou IDs de aplicações.
WITH per_response AS (
  SELECT journey_response_id,
         position,
         created_at,
         timing_capture_version,
         response_timing_metadata,
         response_1_duration_ms AS t1,
         response_2_duration_ms AS t2,
         response_3_duration_ms AS t3,
         hierarchy_1 AS h1,
         hierarchy_2 AS h2,
         hierarchy_3 AS h3
  FROM public.journey_response_fractals
),
per_application AS (
  SELECT journey_response_id,
         COUNT(*) AS fractals,
         COUNT(DISTINCT position) AS positions,
         COUNT(*) FILTER (WHERE
           timing_capture_version = 'focus_elapsed_v1'
           AND response_timing_metadata->>'capture' = 'client_focus_time'
           AND t1 BETWEEN 1 AND 86400000
           AND t2 BETWEEN 1 AND 86400000
           AND t3 BETWEEN 1 AND 86400000
           AND h1 BETWEEN 1 AND 3 AND h2 BETWEEN 1 AND 3 AND h3 BETWEEN 1 AND 3
           AND h1 + h2 + h3 = 6
           AND h1 <> h2 AND h1 <> h3 AND h2 <> h3
           AND response_timing_metadata->'first'->>'interrupted' = 'false'
           AND response_timing_metadata->'second'->>'interrupted' = 'false'
           AND response_timing_metadata->'third'->>'interrupted' = 'false'
         ) AS structurally_valid_fractals,
         COUNT(*) FILTER (WHERE timing_capture_version = 'focus_elapsed_v1') AS instrumented_fractals
  FROM per_response
  GROUP BY journey_response_id
)
SELECT COUNT(*) AS total_applications,
       COUNT(*) FILTER (WHERE instrumented_fractals > 0) AS applications_with_timing,
       COUNT(*) FILTER (WHERE fractals BETWEEN 1 AND 3 AND positions = fractals
                         AND structurally_valid_fractals = fractals) AS structurally_valid_applications,
       SUM(instrumented_fractals) AS instrumented_fractals,
       SUM(fractals) AS stored_fractals
FROM per_application;
