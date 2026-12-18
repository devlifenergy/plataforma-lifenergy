/** Motor automático V2: codificação experimental + cálculo matemático puro.
 * Sem reviewerRef fictício, sem uso de codificações manuais da Etapa 2C.2,
 * sem SQL, sem geração de relatório V1/V2 oficial.
 */
import { auditMeasuredTiming } from './realTimingAudit';
import type { FractalTimingRow } from './realTimingAudit';
import { resolveAppliedFractal, auditFractalMatrix } from './matrixAdapter';
import { POINT_IDS } from './matrix';
import type { PointId } from './matrix';
import { calculateLifenergyV2 } from './core';
import type { CalculationInput, ResponseInput } from './core';
import { validateAutomaticBatch } from './automaticCodingGate';
import type { CodingObservation } from './automaticCodingGate';

export type AutomaticFractalRow = FractalTimingRow & {
  presented_activity: string;
  response_1: string;response_2: string;response_3: string;
  justification_1: string;justification_2: string;justification_3: string;
};
export function buildObservations(rows: readonly AutomaticFractalRow[]): CodingObservation[] {
  return rows.flatMap(r=> ([1,2,3] as const).map(i=>({
    fractalPosition:r.position,responseOrder:i,
    text:r[`response_${i}`],justification:r[`justification_${i}`],
  })));
}
export function prepareAutomaticExperimentalV2(
  rows:readonly AutomaticFractalRow[], modelOutput:unknown, sourceId:string,
  approvedKeys:readonly string[] = [],
) {
  const timingAudit=auditMeasuredTiming(rows);
  const gate=validateAutomaticBatch(buildObservations(rows),modelOutput,POINT_IDS,approvedKeys);
  const issues=[...gate.issues.map(i=>({...i,source:'classification'}))];
  if(!timingAudit.canAnalyzeMeasuredTiming) issues.push({code:'TIMING_INVALID',key:null,detail:'Dados temporais reais ausentes ou inconsistentes.',source:'timing'});
  if(!auditFractalMatrix().ready) issues.push({code:'CATALOG_INVALID',key:null,detail:'A matriz de 18 pontos/81 fractais não passou na auditoria.',source:'catalog'});
  if(typeof sourceId!=='string'||!sourceId.trim())issues.push({code:'SOURCE_ID_MISSING',key:null,detail:'Identificador da aplicação obrigatório.',source:'source'});
  const specification=new Map<number,ReturnType<typeof resolveAppliedFractal>>();
  for(const row of rows){
    try{specification.set(row.position,resolveAppliedFractal(row.vortex??'',row.connection_point??'',row.fractal_code??''));}
    catch{issues.push({code:'FRACTAL_INVALID',key:String(row.position),detail:'Fractal fora da matriz oficial.',source:'catalog'});}
  }
  if(issues.length>0) return {
    status:'experimental_blocked' as const,sourceId,
    automaticGate:gate,timingAudit,issues,result:null,
  };
  const decisionMap=new Map(gate.decisions.map(d=>[`${d.fractalPosition}:${d.responseOrder}`,d]));
  const calculationInput:CalculationInput={
    sourceId,timingSource:'measured',
    fractals:[...rows].sort((a,b)=>a.position-b.position).map(row=>({
      ...specification.get(row.position)!,
      responses:([1,2,3] as const).map(i=>{
        const d=decisionMap.get(`${row.position}:${i}`)!;
        return {order:i,hierarchy:row[`hierarchy_${i}`] as 1|2|3,
          durationSeconds:row[`response_${i}_duration_ms`]!/1000,
          principal:d.principal as PointId,secondary:d.secondary as PointId|null} as ResponseInput;
      }) as [ResponseInput,ResponseInput,ResponseInput],
    })),
  };
  return {
    status:'experimental_calculated_not_validated_for_reports' as const,
    sourceId,automaticGate:gate,timingAudit,issues,
    result:calculateLifenergyV2(calculationInput),
  };
}
