/** Lifenergy V2 - geometria dos 18 pontos validada pelo manual de 03/12/2026.
 * Atenção: ids correspondem à matriz de seleção da versão 1.5.21.
 * Não inclui textos dos fractais nem inventa um 81º fractal ausente na matriz atual.
 */
export const PHI = (1 + Math.sqrt(5)) / 2;

export const CONNECTION_POINTS = [
  { id: 'v1_p4', name: 'Financeiro', vortex: 'consigo', position: 1 },
  { id: 'v1_p5', name: 'Profissional', vortex: 'consigo', position: 2 },
  { id: 'v1_p6', name: 'Intelectual', vortex: 'consigo', position: 4 },
  { id: 'v1_p1', name: 'Físico', vortex: 'consigo', position: 5 },
  { id: 'v1_p3', name: 'Sentimento', vortex: 'consigo', position: 7 },
  { id: 'v1_p2', name: 'Espiritual', vortex: 'consigo', position: 8 },
  { id: 'v2_p1', name: 'Pais', vortex: 'outro', position: 1 },
  { id: 'v2_p6', name: 'Parceiros', vortex: 'outro', position: 2 },
  { id: 'v2_p5', name: 'Subordinados', vortex: 'outro', position: 4 },
  { id: 'v2_p4', name: 'Amigos', vortex: 'outro', position: 5 },
  { id: 'v2_p2', name: 'Cônjuges', vortex: 'outro', position: 7 },
  { id: 'v2_p3', name: 'Filhos', vortex: 'outro', position: 8 },
  { id: 'v3_p1', name: 'Familiar', vortex: 'todo', position: 1 },
  { id: 'v3_p3', name: 'Institucional', vortex: 'todo', position: 2 },
  { id: 'v3_p4', name: 'Processos de vida', vortex: 'todo', position: 4 },
  { id: 'v3_p2', name: 'Social', vortex: 'todo', position: 5 },
  { id: 'v3_p5', name: 'Princípios éticos', vortex: 'todo', position: 7 },
  { id: 'v3_p6', name: 'Finitude', vortex: 'todo', position: 8 },
] as const;

export type PointId = (typeof CONNECTION_POINTS)[number]['id'];
export type Vortex = (typeof CONNECTION_POINTS)[number]['vortex'];
export const TESLA_CYCLE = [1, 2, 4, 8, 7, 5] as const;
const GRAPH_CYCLE = [1, 2, 4, 5, 7, 8] as const;

export function point(id: string) {
  return CONNECTION_POINTS.find((p) => p.id === id);
}

/** Arestas do manual: ciclo custo 1, eixos 1-8/2-7/4-5 custo 2,
 * correspondência holográfica entre vórtices custo 1.
 */
export function buildDistanceMatrix(): number[][] {
  const n = CONNECTION_POINTS.length;
  const d: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => i === j ? 0 : Number.POSITIVE_INFINITY));
  const connect = (a: number, b: number, cost: number) => {
    d[a][b] = Math.min(d[a][b], cost);
    d[b][a] = Math.min(d[b][a], cost);
  };
  for (const v of ['consigo','outro','todo']) {
    const indexOf = (position: number) => CONNECTION_POINTS.findIndex(p => p.vortex === v && p.position === position);
    for (let i = 0; i < GRAPH_CYCLE.length; i++) {
      connect(indexOf(GRAPH_CYCLE[i]), indexOf(GRAPH_CYCLE[(i+1) % GRAPH_CYCLE.length]), 1);
    }
    for (const [a,b] of [[1,8],[2,7],[4,5]]) connect(indexOf(a),indexOf(b),2);
  }
  for (let i=0; i<n; i++) for (let j=i+1; j<n; j++) {
    if (CONNECTION_POINTS[i].position === CONNECTION_POINTS[j].position) connect(i,j,1);
  }
  for (let k=0; k<n; k++) for (let i=0; i<n; i++) for (let j=0; j<n; j++) {
    d[i][j] = Math.min(d[i][j], d[i][k]+d[k][j]);
  }
  return d;
}

export function fibonacci(n: number): number {
  if (!Number.isInteger(n) || n<1) throw new Error('Fibonacci requer n inteiro >= 1');
  if (n <= 2) return 1;
  let a = 1, b = 1;
  for (let k=3; k<=n; k++) [a,b]=[b,a+b];
  return b;
}

export const POINT_IDS: PointId[] = CONNECTION_POINTS.map(p => p.id);
