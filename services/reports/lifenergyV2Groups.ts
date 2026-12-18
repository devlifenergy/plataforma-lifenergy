/** Formação de grupos de padrões — contrato transversal do JSON V1.1.
 * G1, G2 e G3 não são sinônimos de F1, F2 e F3.
 * A IA identifica núcleos de sentido entre todos os fractais;
 * o validador exige que os pontos existam entre as energias reveladas.
 * Nenhum valor numérico, hierarquia ou codificação é alterado.
 */
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import type { calculateLifenergyV2 } from '../mathV2/core';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import { CONNECTION_POINTS } from '../mathV2/matrix';

type Calculation=ReturnType<typeof calculateLifenergyV2>;
export type V2GroupFrame={
  position:number;activity:string;appliedPoint:string;
  responses:Array<{order:number;answer:string;justification:string;
    hierarchy:number;principal:string;secondary:string|null}>;
  intendedFocus:string;calibrated:false;
  title?:undefined;points?:undefined;descriptor?:undefined;
  shortText?:undefined;force?:undefined;attention?:undefined;
};
const nameOf=(id:string)=>CONNECTION_POINTS.find(p=>p.id===id)?.name||id;

export function buildV2GroupFrames(
  rows:readonly AutomaticFractalRow[],calculation:Calculation
):V2GroupFrame[]{
  return [...rows].sort((a,b)=>a.position-b.position).map(row=>{
    const f=calculation.fractals.find(x=>x.code===row.fractal_code);
    if(!f)throw new Error('Fractal ausente na análise dos padrões.');
    return {
      position:row.position,activity:row.presented_activity||'',
      appliedPoint:nameOf(f.appliedPoint),calibrated:false as const,
      intendedFocus:'Fonte de evidência para agrupamentos TRANSVERSAIS. '+
        'Cruzar temas de todos os fractais; nenhum G corresponde a um F por definição.',
      responses:f.responses.map(rr=>{
        const i=rr.order;
        return {order:i,answer:row[`response_${i}`],
          justification:row[`justification_${i}`],
          hierarchy:rr.hierarchy,
          principal:nameOf(rr.principal),
          secondary:rr.secondary?nameOf(rr.secondary):null};
      }),
    };
  });
}

export function alignV2NarrativeGroups(
  narrative:V2EditorialNarrative,frames:readonly V2GroupFrame[],
):V2EditorialNarrative {
  if(narrative.groups.length!==3)throw new Error('A síntese requer três grupos transversais.');
  const known=new Set<string>(CONNECTION_POINTS.map(p=>p.name));
  const exposed=new Set(frames.flatMap(f=>f.responses.flatMap(r=>[
    r.principal,...(r.secondary?[r.secondary]:[])
  ])));
  // Pontos da carta aplicada também são medidos como energia de base.
  for(const frame of frames)exposed.add(frame.appliedPoint);
  const titleKeys=new Set<string>();
  for(let i=0;i<3;i++){
    const g=narrative.groups[i];
    const title=g.title.trim().toLowerCase();
    if(!title||titleKeys.has(title))throw new Error('Os grupos devem ter temas distintos.');
    titleKeys.add(title);
    if(!g.points.length||g.points.some(p=>!known.has(p)||!exposed.has(p))||
       new Set(g.points).size!==g.points.length){
      throw new Error('O grupo G'+(i+1)+' contém ponto não revelado ou duplicado.');
    }
  }
  return narrative;
}

export function groupDescriptor(points:readonly string[]):string{
  const selected=CONNECTION_POINTS.filter(p=>points.includes(p.name));
  if(!selected.length)return 'Campos não identificados';
  const fields=['consigo','outro','todo'] as const;
  const fieldNames={consigo:'Consigo',outro:'Outro',todo:'Todo'};
  const vortex=fields.filter(v=>selected.some(p=>p.vortex===v));
  const vertex=(pos:number)=>[2,4].includes(pos)?3:[5,7].includes(pos)?6:9;
  const vertices=[3,6,9].filter(v=>selected.some(p=>vertex(p.position)===v));
  return 'Campo'+(vortex.length===1?'':'s')+': '+
    vortex.map(v=>fieldNames[v]).join(' + ')+
    ' · Vértice'+(vertices.length===1?' ':'s ')+vertices.join(' e ');
}
