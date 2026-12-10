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
    return {
      fractalPosition:c.fractal_position,responseOrder:i,
      principal:c.principal,secondary:c.secondary||null,
      rationale:c.rationale,evidence,
      confidence:c.confidence as 'alta'|'media'|'baixa',outcome:'coded' as const,
    };
  });
  return {schemaVersion:AUTOMATIC_CODING_SCHEMA,decisions};
}
