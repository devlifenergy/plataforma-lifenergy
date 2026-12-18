/** Integração sem mutação com a matriz atual de seleção de 18 pontos.
 * Bloqueia código inválido e evita derivar k do número da posição no formulário.
 */
import { LIFENERGY_FRACTAL_MATRIX } from '../fractals/lifenergyFractalMatrix';
import { point } from './matrix';
import type { PointId } from './matrix';

export function resolveAppliedFractal(vortexId:string,connectionPointId:string,code:string) {
  const vortex=LIFENERGY_FRACTAL_MATRIX.find(v=>v.id===vortexId);
  const connection=vortex?.connectionPoints.find(p=>p.id===connectionPointId);
  const selected=connection?.fractals.find(f=>f.id===code);
  if(!vortex||!connection||!selected||!point(connectionPointId)) throw new Error('Fractal incompatível com a matriz oficial');
  const k=connection.fractals.findIndex(f=>f.id===code)+1;
  return {code,appliedPoint:connectionPointId as PointId,k,n:connection.fractals.length};
}

export function auditFractalMatrix() {
  const points=LIFENERGY_FRACTAL_MATRIX.flatMap(v=>v.connectionPoints);
  const fractals=points.flatMap(p=>p.fractals);
  const missingPointNames=points.filter(p=>!point(p.id)).map(p=>p.id);
  const duplicateFractals=fractals.map(f=>f.id).filter((id,i,all)=>all.indexOf(id)!==i);
  return {points:points.length,fractals:fractals.length,expectedPoints:18,expectedFractals:81,
    ready:points.length===18&&fractals.length===81&&!duplicateFractals.length&&!missingPointNames.length,
    counts:points.map(p=>({id:p.id,title:p.title.trim(),count:p.fractals.length})),missingPointNames,duplicateFractals};
}
