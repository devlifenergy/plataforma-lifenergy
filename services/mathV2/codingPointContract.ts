/**
 * Contrato determinístico para identificadores dos 18 pontos Lifenergy.
 * Converte SOMENTE rótulos oficiais e IDs oficiais em IDs canônicos.
 * Nunca infere novos pontos, nunca faz correspondência aproximada e não
 * altera resultado incerto, confiança, evidências ou justificativas.
 */
type PointLabel = { readonly id: string; readonly name: string };
const normalize = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

export function canonicalizeAutomaticPointLabels(
  payload: unknown,
  catalog: readonly PointLabel[],
): unknown {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return payload;
  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.decisions)) return payload;

  const ids = new Set<string>();
  const labels = new Map<string, string>();
  for (const p of catalog) {
    if (!p.id || !p.name || ids.has(p.id)) throw new Error('Catálogo V2 inconsistente.');
    ids.add(p.id);
    for (const label of [p.id, p.name]) {
      const key = normalize(label);
      const previous = labels.get(key);
      if (previous && previous !== p.id) throw new Error('Catálogo V2 possui rótulos ambíguos.');
      labels.set(key, p.id);
    }
  }
  if (ids.size !== 18) throw new Error('Catálogo V2 deve conter exatamente 18 pontos.');

  const canon = (value: unknown): unknown => {
    if (typeof value !== 'string') return value;
    return labels.get(normalize(value)) ?? value;
  };
  return {
    ...record,
    decisions: record.decisions.map(d => {
      if (!d || typeof d !== 'object' || Array.isArray(d)) return d;
      const decision = d as Record<string, unknown>;
      return { ...decision, principal: canon(decision.principal), secondary: canon(decision.secondary) };
    }),
  };
}
