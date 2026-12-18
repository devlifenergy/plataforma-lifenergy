/** Evidências diretas distintas da energia de base das cartas aplicadas.
 * Fonte: decisões já usadas no cálculo V2; nenhuma nova classificação é feita.
 */
import type { calculateLifenergyV2 } from '../mathV2/core';
import { CONNECTION_POINTS } from '../mathV2/matrix';

type Calculation=ReturnType<typeof calculateLifenergyV2>;

export function responseCitedPointNames(result:Calculation):string[] {
  const ids=new Set<string>();
  for(const fr of result.fractals)for(const response of fr.responses){
    ids.add(response.principal);
    if(response.secondary)ids.add(response.secondary);
  }
  return CONNECTION_POINTS.filter(p=>ids.has(p.id)).map(p=>p.name);
}

export function baseOnlyPointNames(result:Calculation):string[] {
  const cited=new Set(responseCitedPointNames(result));
  const bases=new Set(result.fractals.map(fr=>fr.appliedPoint));
  return CONNECTION_POINTS.filter(p=>bases.has(p.id)&&!cited.has(p.name)).map(p=>p.name);
}
