/**
 * Usa codificacoes ja registradas na aplicacao autenticada (Etapa 2C.2).
 * NAO escreve no banco, NAO inventa revisao e NAO altera a matematica.
 * A origem 'submitted' permanece expressamente identificada como provisoria.
 */
import { AUTOMATIC_CODING_SCHEMA } from './automaticCodingGate';
import type { AutomaticFractalRow } from './automaticCodingEngine';
import type { AutomaticDecision } from './automaticCodingGate';

export type RegisteredCodingRow={
  fractal_position:number;response_order:number;principal:string;
  secondary:string|null;rationale:string;confidence:string;status:string;
  codebook_version:string|null;
};
/** Regra geral de calibracao contextual: sucesso profissional percebido nao e dinheiro.
 * Apenas em codificacoes SUBMETIDAS, que ainda nao passaram por revisao.
 * Nao altera a codificacao armazenada nem toca codificacoes aprovadas.
 */
const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function correctedProfessionalPoint(
 row:AutomaticFractalRow, responseOrder:1|2|3, coding:RegisteredCodingRow,
):boolean {
  if(coding.status!=='submitted'||coding.principal!=='v1_p4')return false;
  const fields=row as unknown as Record<string,unknown>;
  const answer=plain(String(fields['response_'+responseOrder]??''));
  const why=plain(String(fields['justification_'+responseOrder]??''));
  const context=plain(row.presented_activity||'');
  const combined=answer+' '+why;
  // A resposta trata da imagem de pessoa bem-sucedida no olhar de terceiros.
  const success=/\b(bem[ -]?sucedid[oa]s?|sucesso|realizad[oa]s?)\b/.test(combined);
  const perception=/\b(pessoas|veem|perceb|acham|imagem|reconhec|visto|sentem)\b/.test(context+' '+why);
  const money=/(?:dinheir|financ|invest|patrimon|salari|renda|ganho material|capital|riquez|reais|economia|lucro)/.test(combined);
  return success&&perception&&!money;
}

export function buildRegisteredCodingBatch(
  rows:readonly AutomaticFractalRow[], codings:readonly RegisteredCodingRow[]
): {schemaVersion:typeof AUTOMATIC_CODING_SCHEMA;decisions:AutomaticDecision[]}|null {
  if(codings.length===0) return null;
  const expected=rows.length*3;
  if(codings.length!==expected) throw new Error('REGISTERED_CODING_INCOMPLETE');
  const seen=new Set<string>();
  const decisions:AutomaticDecision[]=codings.map(c=>{
    const key=c.fractal_position+':'+c.response_order;
    if(seen.has(key)||!rows.some(r=>r.position===c.fractal_position)||
      ![1,2,3].includes(c.response_order))throw new Error('REGISTERED_CODING_INVALID');
    seen.add(key);
    if(!['submitted','approved','reviewed'].includes(c.status))throw new Error('REGISTERED_CODING_STATUS');
    const source=rows.find(r=>r.position===c.fractal_position)!;
    const i=c.response_order as 1|2|3;
    const evidence=String((source as unknown as Record<string,unknown>)['response_'+i]??'').trim().slice(0,300);
    if(!evidence || typeof c.rationale!=='string'||c.rationale.trim().length<8)
      throw new Error('REGISTERED_CODING_EVIDENCE');
    const applyProfessionalRule=correctedProfessionalPoint(source,i,c);
    return {
      fractalPosition:c.fractal_position,responseOrder:i,
      principal:applyProfessionalRule?'v1_p5':c.principal,
      secondary:c.secondary||null,
      rationale:applyProfessionalRule
        ? 'Calibracao contextual V2: ser percebido como bem-sucedido refere-se a realizacao profissional, nao a recursos financeiros; codigo original preservado no banco.'
        : c.rationale,
      evidence,
      confidence:c.confidence as 'alta'|'media'|'baixa',outcome:'coded' as const,
    };
  });
  return {schemaVersion:AUTOMATIC_CODING_SCHEMA,decisions};
}
