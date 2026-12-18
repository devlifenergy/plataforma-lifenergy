/** Motor numérico Lifenergy V2 - execução pura, sem IA e sem acesso ao banco.
 * Referência canônica: especificação v1.1, motor sim/engine2.js (SHA-256 c1f77317…dc551).
 * A codificação ponto principal/secundário deve chegar APROVADA e registrada.
 * Os tempos são obrigatórios e precisam indicar origem. Nenhum tempo é inventado.
 * A aproximação numérica do pico das ondas deve ser calibrada contra o motor
 * validado (charts4.py / motor v2) antes de habilitação em produção.
 */
import { CONNECTION_POINTS, POINT_IDS, PHI, TESLA_CYCLE, buildDistanceMatrix, fibonacci, point } from './matrix';
import type { PointId, Vortex } from './matrix';

export type TimingSource = 'measured' | 'simulated';
export type ResponseInput = {
  order: 1 | 2 | 3;
  hierarchy: 1 | 2 | 3;
  durationSeconds: number;
  principal: PointId;
  secondary?: PointId | null;
};
export type FractalInput = {
  code: string;
  appliedPoint: PointId;
  k: number;
  n: number;
  responses: [ResponseInput, ResponseInput, ResponseInput];
};
export type CalculationInput = {
  fractals: FractalInput[];
  timingSource: TimingSource;
  /** Dados reais podem ser usados apenas quando durationSeconds vêm da captura. */
  sourceId?: string;
};
export type CalculatedResponse = ResponseInput & {
  amplitude: number;
  fluency: number;
  band: -1 | 0 | 1;
  energy: number;
  frequency: number;
  start: number;
  factor: number;
  effectiveEnergy: number;
};
export type CalculatedFractal = {
  code: string;
  appliedPoint: PointId;
  P: number;
  fib: number;
  synchrony: number;
  factor: number;
  transformation: number;
  responses: CalculatedResponse[];
};
export type CalculatedPoint = {
  id: PointId;
  name: string;
  vortex: Vortex;
  position: number;
  revealed: number;
  clarity: number;
  totalEnergy: number;
  measuredPct: number;
  totalPct: number;
};

const D = buildDistanceMatrix();
const index = (id: PointId) => POINT_IDS.indexOf(id);
const median = (values: number[]) => { const a=[...values].sort((x,y)=>x-y); return a[Math.floor(a.length/2)]===undefined?NaN: a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2; };
const finite = (v: number) => Number.isFinite(v);
const bandOf = (tau: number): -1|0|1 => tau >= PHI ? 1 : tau < 1/PHI ? -1 : 0;
const sum = (xs: number[]) => xs.reduce((a,b)=>a+b,0);

/** Sintonia = pico ABSOLUTO da soma das ondas / soma de amplitudes,
 * na janela [início da última resposta, + período da mais lenta].
 * 2000 amostras + pontos finais: método do motor de referência JSON V4.
 */
export function waveSynchrony(waves: Array<{ amplitude: number; frequency: number; start: number }>, samples=2000): number {
  const maxStart = Math.max(...waves.map(w=>w.start));
  const minFrequency = Math.min(...waves.map(w=>w.frequency));
  const end = maxStart + 1/minFrequency;
  const divisor = sum(waves.map(w=>w.amplitude));
  if (!(minFrequency>0) || !(divisor>0)) throw new Error('Onda inválida');
  let peak=0;
  for(let i=0; i<=samples; i++) {
    const t = maxStart + (end-maxStart)*i/samples;
    let current=0;
    for (const w of waves) current+=w.amplitude * Math.sin(2*Math.PI*w.frequency*(t-w.start));
    peak=Math.max(peak,Math.abs(current));
  }
  return Math.min(1,peak/divisor);
}

export function calculateLifenergyV2(input: CalculationInput) {
  if(!input.fractals.length || input.fractals.length>3) throw new Error('São necessários 1 a 3 fractais.');
  if(!['measured','simulated'].includes(input.timingSource)) throw new Error('Origem do tempo inválida.');
  const times: number[] = [];
  const seenCodes = new Set<string>();
  for(const fr of input.fractals) {
    if(!point(fr.appliedPoint)) throw new Error('Ponto aplicado inválido');
    if(seenCodes.has(fr.code)) throw new Error('Fractal duplicado');
    seenCodes.add(fr.code);
    if(!Number.isInteger(fr.n) || !Number.isInteger(fr.k) || fr.k<1 || fr.k>fr.n || fr.n>6) throw new Error('Posição k/n inválida');
    if(fr.responses.length!==3) throw new Error('Fractal requer três respostas');
    if([...new Set(fr.responses.map(r=>r.order))].length!==3 || [...new Set(fr.responses.map(r=>r.hierarchy))].length!==3) throw new Error('Ordem/hierarquia devem ser 1,2,3 sem repetição');
    for(const r of fr.responses){
      if(!finite(r.durationSeconds) || r.durationSeconds<=0) throw new Error('Tempo de escrita ausente ou inválido; não imputar automaticamente');
      if(!point(r.principal) || (r.secondary && !point(r.secondary)) || r.principal===r.secondary) throw new Error('Codificação de ponto inválida');
      times.push(r.durationSeconds);
    }
  }
  const referenceSeconds=median(times);
  const revealed=Object.fromEntries(POINT_IDS.map(id=>[id,0])) as Record<PointId,number>;
  const calculatedFractals:CalculatedFractal[]=[];
  for(const fr of input.fractals){
    const P=PHI**(-(fr.k-1));
    const fib=fibonacci(fr.n-fr.k+1);
    let cumulative=0;
    const orderedResponses=[...fr.responses].sort((a,b)=>a.order-b.order);
    const rs:CalculatedResponse[]=orderedResponses.map(r=>{
      cumulative+=r.durationSeconds;
      const fluency=referenceSeconds/r.durationSeconds;
      const band=bandOf(fluency);
      const amplitude=P*PHI**(r.hierarchy-1);
      return {...r, amplitude,fluency,band,energy:amplitude*PHI**band,frequency:fluency/fib,start:cumulative/referenceSeconds,factor:0,effectiveEnergy:0};
    });
    const synchrony=waveSynchrony(rs);
    const factor=1/PHI+(1-1/PHI)*synchrony;
    rs.forEach(r=>{r.factor=factor;r.effectiveEnergy=r.energy*factor;});
    revealed[fr.appliedPoint]+=P;
    for(const r of rs){
      const nTargets=r.secondary?2:1;
      revealed[r.principal]+=r.effectiveEnergy/nTargets;
      if(r.secondary) revealed[r.secondary]+=r.effectiveEnergy/nTargets;
    }
    let inversions=0;
    const ordered=[...rs].sort((a,b)=>a.order-b.order);
    for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if(ordered[i].hierarchy<ordered[j].hierarchy)inversions++;
    calculatedFractals.push({code:fr.code,appliedPoint:fr.appliedPoint,P,fib,synchrony,factor,transformation:inversions/3,responses:rs});
  }
  const points=CONNECTION_POINTS.map((p,j)=>{
    const clarity=1-input.fractals.reduce((product,fr)=>product*(1-PHI**(-(fr.k-1))*PHI**(-D[index(fr.appliedPoint)][j])),1);
    const resonance=sum(POINT_IDS.map((id,i)=>i===j?0:revealed[id]*PHI**(-D[i][j])));
    return {...p,revealed:revealed[p.id],clarity,totalEnergy:revealed[p.id]+(1-clarity)*resonance,measuredPct:0,totalPct:0};
  });
  const projectedSum=sum(points.map(p=>p.totalEnergy));
  const revealedSum=sum(points.map(p=>p.revealed));
  for(const p of points){p.totalPct=p.totalEnergy/projectedSum;p.measuredPct=p.revealed/projectedSum;}
  const aggregates=(selector:(p:typeof points[number])=>string)=>{
    const keys=[...new Set(points.map(selector))];
    return Object.fromEntries(keys.map(key=>[key, {
      totalPct:sum(points.filter(p=>selector(p)===key).map(p=>p.totalPct)),
      measuredPct:sum(points.filter(p=>selector(p)===key).map(p=>p.measuredPct)),
    }]));
  };
  const vortex=aggregates(p=>p.vortex);
  const vertex=aggregates(p=>p.position===1||p.position===8?'9':p.position===2||p.position===4?'3':'6');
  const hemisphere=aggregates(p=>[1,2,4].includes(p.position)?'HE':'HD');
  const clarityMean=sum(points.map(p=>p.clarity))/18;
  const dominant=points.reduce((a,b)=>a.revealed>=b.revealed?a:b);
  const shares=points.map(p=>p.revealed/Math.max(revealedSum,Number.EPSILON));
  const hhi=sum(shares.map(p=>p*p));
  const cohesion=Math.max(0,(hhi-1/18)/(1-1/18));
  const ideal=POINT_IDS.map(id=>PHI**(-D[index(dominant.id)][index(id)]));
  const dot=sum(points.map((p,i)=>p.revealed*ideal[i]));
  const normMeasured=Math.sqrt(sum(points.map(p=>p.revealed**2)));
  const normIdeal=Math.sqrt(sum(ideal.map(x=>x*x)));
  const harmony=(normMeasured>0&&normIdeal>0)?dot/(normMeasured*normIdeal):0;
  const synchronyMean=sum(calculatedFractals.map(f=>f.synchrony))/calculatedFractals.length;
  const orderOfVortices: Vortex[] = (['consigo','outro','todo'] as Vortex[]).sort((a,b)=>vortex[a].measuredPct-vortex[b].measuredPct);
  const cycleIndex=TESLA_CYCLE.indexOf(dominant.position as typeof TESLA_CYCLE[number]);
  const trailOrder=Array.from({length:6},(_,i)=>TESLA_CYCLE[(i+cycleIndex+1)%6]);
  const trail=orderOfVortices.map(v=>{
    const candidate=trailOrder.map(pos=>points.find(p=>p.position===pos&&p.vortex===v)).find(p=>p&&p.revealed<=1e-10&& !input.fractals.some(f=>f.appliedPoint===p.id));
    return {vortex:v,pointId:candidate?.id||null,pointName:candidate?.name||null,fractalK: candidate?1:null};
  });
  return {
    modelVersion:'lifenergy_math_v2_canonical_1_1',sourceId:input.sourceId||null,timingSource:input.timingSource,
    referenceSeconds,fractals:calculatedFractals,points,
    totalRevealed:revealedSum,totalProjected:projectedSum,measuredFraction:revealedSum/projectedSum,clarityMean,
    transformationMean:sum(calculatedFractals.map(f=>f.transformation))/calculatedFractals.length,
    synchronyMean,cohesion,harmony,
    dominant:{id:dominant.id,name:dominant.name,position:dominant.position},
    aggregates:{vortex,vertex,hemisphere},trail,
    numericalMethod:{synchronySamples:2000,peak:'max_abs',scope:'um período da onda mais lenta após última resposta'}
  };
}
