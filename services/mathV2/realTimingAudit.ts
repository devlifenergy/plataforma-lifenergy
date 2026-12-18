/**
 * Lifenergy Digital — Modelo Matemático V2 — Etapa 2A
 * Auditoria pura de tempos reais antes de qualquer cálculo V2.
 * Não acessa o banco, não usa IA, não lê respostas textuais, não altera V1.
 * Uma amostra corresponde a 1–3 fractais de uma mesma aplicação.
 */

export type RecordedTiming = {
  first_input_at?: unknown;
  last_input_at?: unknown;
  input_count?: unknown;
  interrupted?: unknown;
};

export type TimingMetadata = {
  capture?: unknown;
  first?: unknown;
  second?: unknown;
  third?: unknown;
};

export type FractalTimingRow = {
  position: number;
  vortex: string | null;
  connection_point: string | null;
  fractal_code: string | null;
  hierarchy_1: number;
  hierarchy_2: number;
  hierarchy_3: number;
  response_1_duration_ms: number | null;
  response_2_duration_ms: number | null;
  response_3_duration_ms: number | null;
  timing_capture_version: string | null;
  response_timing_metadata: unknown;
};

export type AuditIssue = {
  position: number | null;
  code:
    | 'FRACTAL_COUNT'
    | 'FRACTAL_POSITION'
    | 'FRACTAL_DUPLICATED'
    | 'MATRIX_IDS_INCONSISTENT'
    | 'HIERARCHY_INVALID'
    | 'TIMING_VERSION_INVALID'
    | 'DURATION_INVALID'
    | 'METADATA_INVALID'
    | 'INPUT_EVENT_INVALID'
    | 'INPUT_TIMESTAMPS_INVALID'
    | 'INTERRUPTION_REPORTED';
  detail: string;
};

export type TimingAudit = {
  auditVersion: 'math_v2_real_timing_audit_2a';
  timingCaptureVersion: 'focus_elapsed_v1';
  fractalCount: number;
  responseCount: number;
  validDurationCount: number;
  canAnalyzeMeasuredTiming: boolean;
  /** Sem classificação aprovada de pontos principal/secundário não calcular V2 integral. */
  canCalculateFullV2: false;
  referenceSeconds: number | null;
  durationTotalSeconds: number | null;
  issues: AuditIssue[];
};

const RESPONSE_KEYS = [
  { duration: 'response_1_duration_ms', meta: 'first' },
  { duration: 'response_2_duration_ms', meta: 'second' },
  { duration: 'response_3_duration_ms', meta: 'third' },
] as const;

function objectOrNull(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function validTimestamp(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Valida apenas a qualidade instrumental dos dados reais.
 * Os códigos são verificados quanto à coerência sintática; a correspondência à
 * matriz canônica e a codificação principal/secundária exigem validação à parte.
 * Nunca estima tempos ausentes nem interpreta o texto de respostas.
 */
export function auditMeasuredTiming(rows: readonly FractalTimingRow[]): TimingAudit {
  const issues: AuditIssue[] = [];
  const durations: number[] = [];
  let validDurationCount = 0;
  const issue = (position: number | null, code: AuditIssue['code'], detail: string) => {
    issues.push({ position, code, detail });
  };

  if (rows.length < 1 || rows.length > 3) {
    issue(null, 'FRACTAL_COUNT', 'Uma aplicação precisa conter de 1 a 3 fractais.');
  }

  const seenPositions = new Set<number>();
  const seenFractals = new Set<string>();

  for (const row of rows) {
    const pos = Number.isInteger(row.position) ? row.position : null;
    if (pos === null || pos < 1 || pos > 3) {
      issue(pos, 'FRACTAL_POSITION', 'Posição fora do intervalo 1–3.');
    } else if (seenPositions.has(pos)) {
      issue(pos, 'FRACTAL_DUPLICATED', 'Posição repetida na aplicação.');
    }
    if (pos !== null) seenPositions.add(pos);

    const code = row.fractal_code || '';
    const applied = row.connection_point || '';
    const vortex = row.vortex || '';
    if (!/^v[1-3]_p[1-6]_f[1-6]$/.test(code) ||
        !/^v[1-3]_p[1-6]$/.test(applied) ||
        !/^v[1-3]$/.test(vortex) ||
        !code.startsWith(applied + '_f') ||
        !applied.startsWith(vortex + '_')) {
      issue(pos, 'MATRIX_IDS_INCONSISTENT', 'Identificadores de fractal/vórtice/ponto inconsistentes.');
    }
    if (seenFractals.has(code)) issue(pos, 'FRACTAL_DUPLICATED', 'Código de fractal duplicado.');
    seenFractals.add(code);

    const hierarchies = [row.hierarchy_1, row.hierarchy_2, row.hierarchy_3];
    if (hierarchies.some(h => !Number.isInteger(h)) ||
        [...hierarchies].sort((a,b) => a - b).join(',') !== '1,2,3') {
      issue(pos, 'HIERARCHY_INVALID', 'Hierarquias precisam conter exatamente 1, 2 e 3.');
    }

    if (row.timing_capture_version !== 'focus_elapsed_v1') {
      issue(pos, 'TIMING_VERSION_INVALID', 'Versão de captura ausente ou incompatível.');
    }

    const metadata = objectOrNull(row.response_timing_metadata);
    if (!metadata || metadata.capture !== 'client_focus_time') {
      issue(pos, 'METADATA_INVALID', 'Método de captura não reconhecido.');
    }

    for (const [index, keys] of RESPONSE_KEYS.entries()) {
      const duration = row[keys.duration];
      if (typeof duration !== 'number' || !Number.isInteger(duration) ||
          duration < 1 || duration > 86_400_000) {
        issue(pos, 'DURATION_INVALID', `Resposta ${index + 1}: duração ausente ou inválida.`);
      } else {
        validDurationCount++;
        durations.push(duration);
      }

      const event = objectOrNull(metadata?.[keys.meta]);
      if (!event || !Number.isInteger(event.input_count) ||
          (event.input_count as number) < 1 || (event.input_count as number) >= 100_000 ||
          typeof event.interrupted !== 'boolean') {
        issue(pos, 'INPUT_EVENT_INVALID', `Resposta ${index + 1}: contagem/indicador de interrupção inválidos.`);
      } else if (event.interrupted) {
        issue(pos, 'INTERRUPTION_REPORTED', `Resposta ${index + 1}: interrupção sinalizada; revisar antes de calcular.`);
      }

      const start = validTimestamp(event?.first_input_at);
      const end = validTimestamp(event?.last_input_at);
      if (start === null || end === null || end < start) {
        issue(pos, 'INPUT_TIMESTAMPS_INVALID', `Resposta ${index + 1}: horários de entrada ausentes ou incoerentes.`);
      }
    }
  }

  // Exigir posições cronológicas contíguas de 1 a N, sem lacunas.
  const expectedPositions = Array.from({length: rows.length}, (_, i) => i + 1);
  const sortedPositions = [...seenPositions].sort((a,b) => a - b);
  if (expectedPositions.join(',') !== sortedPositions.join(',')) {
    issue(null, 'FRACTAL_POSITION', 'Posições devem ser contíguas, iniciando em 1.');
  }

  // A referência temporal só é liberada para um conjunto integralmente validado.
  const canAnalyzeMeasuredTiming = issues.length === 0 && durations.length === rows.length * 3;
  return {
    auditVersion: 'math_v2_real_timing_audit_2a',
    timingCaptureVersion: 'focus_elapsed_v1',
    fractalCount: rows.length,
    responseCount: rows.length * 3,
    validDurationCount,
    canAnalyzeMeasuredTiming,
    canCalculateFullV2: false,
    referenceSeconds: canAnalyzeMeasuredTiming ? median(durations) / 1000 : null,
    durationTotalSeconds: canAnalyzeMeasuredTiming ? durations.reduce((a, b) => a + b, 0) / 1000 : null,
    issues,
  };
}
