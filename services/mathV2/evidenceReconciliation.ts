/**
 * Reconciliação conservadora da evidência citada pela classificação automática.
 * A IA por vezes parafraseia um trecho da resposta. Quando o próprio trecho
 * fornece uma âncora lexical inequívoca, substituímos somente a citação por
 * texto LITERAL da aplicação. Jamais mudamos código, secundário, confiança,
 * justificativa, resposta ou cálculos e jamais aceitamos evidência inventada.
 *
 * O gate estrito isGroundedEvidence continua sendo aplicado depois daqui.
 */
import { isGroundedEvidence } from './automaticCodingGate';
import type { AutomaticDecision,CodingObservation } from './automaticCodingGate';
import { buildObservations } from './automaticCodingEngine';
import type { AutomaticFractalRow } from './automaticCodingEngine';

type Dict=Record<string,unknown>;
const object=(value:unknown):value is Dict=>
  !!value&&typeof value==='object'&&!Array.isArray(value);

const TOKEN=/[\p{L}\p{M}\p{N}]+/gu;
const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const STOP=new Set([
  'dessa','desse','assim','sobre','quando','porque','tambem','ainda',
  'muito','muita','muitos','muitas','outros','outras','outra','outro',
  'para','pelas','pelos','pela','pelo','estou','esta','este','estas',
  'estes','isso','esse','essa','sendo','como','mesmo','mesma','mesmos',
  'minha','minhas','meus','nosso','nossa','voces','voce','todas','todos'
]);
type Token={value:string;start:number;end:number};
function words(s:string):Token[]{
  return [...s.matchAll(TOKEN)].map(m=>({
    value:normalize(m[0]),start:m.index??0,end:(m.index??0)+m[0].length
  })).filter(t=>t.value.length>=5&&!STOP.has(t.value));
}
function matches(a:string,b:string):boolean{
  if(a===b)return true;
  // Flexões como desatento / desatencioso: apenas raiz extensa, não similaridade vaga.
  return a.length>=8 && b.length>=8 && a.slice(0,7)===b.slice(0,7);
}
type Candidate={text:string;matched:number;strength:number};
function candidateQuote(evidence:string,source:string):Candidate|null{
  if(source.trim().length<4)return null;
  const wanted=words(evidence);
  if(!wanted.length)return null;
  const tokens=words(source);
  let strongest:Token|null=null;
  let strength=0;
  const paired=new Set<number>();
  for(let i=0;i<wanted.length;i++){
    for(const t of tokens){
      if(!matches(wanted[i].value,t.value))continue;
      paired.add(i);
      const current=wanted[i].value===t.value
        ?100+Math.min(wanted[i].value.length,t.value.length)
        :Math.min(wanted[i].value.length,t.value.length);
      if(current>strength){strength=current;strongest=t;}
    }
  }
  // Mais da metade das palavras significativas da citação precisam ter lastro.
  if(!strongest || paired.size<Math.ceil(wanted.length/2))return null;
  const stripped=source.trim();
  // Respostas curtas: preserva a frase integral, não há risco de cortar a prova.
  if(stripped.length<=160)return {text:stripped,matched:paired.size,strength};
  const anchor=strongest.start;
  let start=Math.max(0,anchor-75);
  let end=Math.min(source.length,strongest.end+75);
  if(start>0){const space=source.indexOf(' ',start);if(space>=0 && space<anchor)start=space+1;}
  if(end<source.length){const space=source.lastIndexOf(' ',end);if(space>strongest.end)end=space;}
  const quote=source.slice(start,end).trim();
  return quote.length>=4&&quote.length<=450
    ? {text:quote,matched:paired.size,strength}:null;
}
function sourceQuote(evidence:string,observation:CodingObservation):string|null{
  if(evidence.length<4||evidence.length>450)return null;
  const candidates=[
    candidateQuote(evidence,observation.text),
    candidateQuote(evidence,observation.justification)
  ].filter((v):v is Candidate=>!!v).sort((a,b)=>
    b.matched-a.matched||b.strength-a.strength);
  const result=candidates[0]?.text??null;
  return result && isGroundedEvidence(result,observation)?result:null;
}
export type EvidenceReconciliation={
 classification:unknown; repairedKeys:readonly string[];
};
export function reconcileAutomaticEvidence(
 rows:readonly AutomaticFractalRow[],
 payload:unknown,
 immutableKeys:readonly string[]=[]
):EvidenceReconciliation{
 const none={classification:payload,repairedKeys:[] as string[]};
 if(!object(payload)||!Array.isArray(payload.decisions))return none;
 const approved=new Set(immutableKeys);
 const source=new Map(buildObservations(rows).map(o=>[
  o.fractalPosition+':'+o.responseOrder,o
 ]));
 const repairedKeys:string[]=[];
 const decisions=payload.decisions.map(item=>{
   if(!object(item)||item.outcome!=='coded')return item;
   const key=item.fractalPosition+':'+item.responseOrder;
   if(approved.has(key))return item;
   const observation=source.get(key);
   if(!observation||typeof item.evidence!=='string'||
      item.evidence.length<4||item.evidence.length>450||
      isGroundedEvidence(item.evidence,observation))return item;
   const literal=sourceQuote(item.evidence,observation);
   if(!literal)return item; // Evidência genuinamente sem suporte: gate continua bloqueando.
   repairedKeys.push(key);
   return {...item,evidence:literal} as AutomaticDecision;
 });
 return {
   classification:{...payload,decisions},
   repairedKeys
 };
}
