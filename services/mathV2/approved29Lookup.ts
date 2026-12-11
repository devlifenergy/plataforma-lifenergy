/** Resolução canônica das 195 codificações históricas aprovadas (29 casos).
 * Prioridade: jornada identificada → fractal + texto → apenas correspondência
 * inequívoca. Não copia codificação de outro caso quando há conflito.
 * Nenhuma resposta/justificativa histórica é armazenada no código fonte.
 */
import { createHash } from 'node:crypto';
import { AUTOMATIC_CODING_SCHEMA } from './automaticCodingGate';
import type { AutomaticDecision } from './automaticCodingGate';
import type { AutomaticFractalRow } from './automaticCodingEngine';
import { APPROVED29_CASES, APPROVED29_ROWS, APPROVED29_SOURCE_COUNT } from './approved29Data';
import { POINT_IDS } from './matrix';

type ApprovedEntry={caseIndex:number;fractal:string;order:number;hash:string;
  principal:string;secondary:string|null;confidence:'alta'|'media'|'baixa';hierarchy:number};
const approved:ApprovedEntry[]=APPROVED29_ROWS.map(r=>({
  caseIndex:r[0],fractal:r[1],order:r[2],hash:r[3],
  principal:r[4],secondary:r[5],confidence:r[6] as 'alta'|'media'|'baixa',
  hierarchy:r[7],
}));
const normalize=(text:string)=>text.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ');
export function approved29Fingerprint(text:string):string {
  return createHash('sha256').update(normalize(text),'utf8').digest('hex');
}
export function auditApproved29Data():{cases:number;responses:number;ambiguousTexts:number;valid:boolean}{
  const codes=new Set<string>();let valid=true;
  const byText=new Map<string,Set<string>>();
  for(const e of approved){
    if(!APPROVED29_CASES[e.caseIndex]||!POINT_IDS.includes(e.principal as typeof POINT_IDS[number])||
      (e.secondary!==null&&!POINT_IDS.includes(e.secondary as typeof POINT_IDS[number]))||
      e.secondary===e.principal||![1,2,3].includes(e.order)||e.hash.length!==64)valid=false;
    const key=e.fractal+':'+e.hash,pointKey=e.principal+':'+String(e.secondary);
    if(!byText.has(key))byText.set(key,new Set());
    byText.get(key)!.add(pointKey);
    codes.add(String(e.caseIndex));
  }
  return {cases:codes.size,responses:approved.length,
    ambiguousTexts:[...byText.values()].filter(s=>s.size>1).length,
    valid:valid&&approved.length===APPROVED29_SOURCE_COUNT&&codes.size===29};
}
type Observation={position:number;order:1|2|3;fractal:string;text:string;
  justification:string;hash:string};
export type Approved29Resolution={
  schemaVersion:typeof AUTOMATIC_CODING_SCHEMA;
  decisions:AutomaticDecision[];
  keys:string[];
  matched:number;
  total:number;
  caseId:string|null;
  source:'approved_journey'|'approved_context'|'approved_unique'|'none';
  ambiguous:number;
};
export function resolveApproved29Codings(
  rows:readonly AutomaticFractalRow[],journeyCode:string|null|undefined
):Approved29Resolution{
  const obs:Observation[]=[...rows].sort((a,b)=>a.position-b.position)
    .flatMap(r=>([1,2,3] as const).map(i=>({
      position:r.position,order:i,fractal:String(r.fractal_code??''),
      text:r[`response_${i}`],justification:r[`justification_${i}`],
      hash:approved29Fingerprint(r[`response_${i}`]),
    })));
  let caseIndex=APPROVED29_CASES.findIndex(x=>x[1]===journeyCode);
  let source:Approved29Resolution['source']=caseIndex>=0?'approved_journey':'none';
  if(caseIndex<0){
    const scores=new Map<number,number>();
    for(const o of obs){
      const casesWithMatch=new Set(approved.filter(e=>e.fractal===o.fractal&&e.hash===o.hash).map(e=>e.caseIndex));
      for(const idx of casesWithMatch)scores.set(idx,(scores.get(idx)||0)+1);
    }
    const scoresSorted=[...scores].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    if(scoresSorted.length>0&&scoresSorted[0][1]>=2&&
      (scoresSorted.length===1||scoresSorted[0][1]>scoresSorted[1][1])){
      caseIndex=scoresSorted[0][0];source='approved_context';
    }
  }
  const decisions:AutomaticDecision[]=[];const keys:string[]=[];let ambiguous=0;
  for(const o of obs){
    const sameText=approved.filter(e=>e.fractal===o.fractal&&e.hash===o.hash);
    const caseMatched=caseIndex>=0?sameText.filter(e=>e.caseIndex===caseIndex):[];
    let candidates=caseMatched.length?caseMatched:sameText;
    // Se a jornada é conhecida, nunca herdar codificação contraditória
    // de outra jornada. Resposta nova = reclassificação fora do histórico.
    if(source==='approved_journey'&&!caseMatched.length)candidates=[];
    if(candidates.length===0)continue;
    const differing=new Set(candidates.map(e=>e.principal+':'+e.secondary));
    if(differing.size>1){
      if(caseMatched.length){
        const sameOrder=caseMatched.filter(e=>e.order===o.order);
        if(sameOrder.length===1)candidates=sameOrder;
        else {ambiguous++;continue;}
      }else{ambiguous++;continue;}
    }
    const approvedCode=candidates[0];
    const evidence=o.text.trim().slice(0,300);
    const grounded=evidence.length>=4?evidence:o.justification.trim().slice(0,300);
    if(grounded.length<4){ambiguous++;continue;}
    const key=o.position+':'+o.order;
    decisions.push({
      fractalPosition:o.position,responseOrder:o.order,
      principal:approvedCode.principal,secondary:approvedCode.secondary,
      evidence:grounded,rationale:'Classificação homologada no histórico Lifenergy V4, caso '+
        APPROVED29_CASES[approvedCode.caseIndex][0]+
        ', identificada por correspondência exata de fractal e texto.',
      confidence:approvedCode.confidence,outcome:'coded',
    });
    keys.push(key);
  }
  return {schemaVersion:AUTOMATIC_CODING_SCHEMA,decisions,keys,
    matched:decisions.length,total:obs.length,ambiguous,
    caseId:caseIndex>=0?APPROVED29_CASES[caseIndex][0]:null,
    source:decisions.length?source==='none'?'approved_unique':source:'none'};
}
export function overlayApproved29(
  autoResult:unknown,approvedResult:Approved29Resolution
):unknown {
  if(!autoResult||typeof autoResult!=='object')return autoResult;
  const response=autoResult as {schemaVersion?:string;decisions?:AutomaticDecision[]};
  if(!Array.isArray(response.decisions))return autoResult;
  const locked=new Map(approvedResult.decisions.map(d=>[d.fractalPosition+':'+d.responseOrder,d]));
  return {schemaVersion:AUTOMATIC_CODING_SCHEMA,
    decisions:response.decisions.map(d=>locked.get(d.fractalPosition+':'+d.responseOrder)||d)};
}
