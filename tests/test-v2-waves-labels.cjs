/* Legibilidade dos rótulos do gráfico de ondas: dados A23 com tempos reais. */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {buildLifenergyV2WavesGraphic}=require('../.build/editorial-check/services/reports/lifenergyV2Charts.js');
const applied=[
 {code:'v1_p4_f1',appliedPoint:'v1_p4',k:1,n:5,responses:[
  {order:1,hierarchy:3,durationSeconds:16.071,principal:'v1_p4'},
  {order:2,hierarchy:1,durationSeconds:5.972,principal:'v1_p5'},
  {order:3,hierarchy:2,durationSeconds:4.910,principal:'v3_p1'}]},
 {code:'v2_p1_f4',appliedPoint:'v2_p1',k:4,n:4,responses:[
  {order:1,hierarchy:1,durationSeconds:7.193,principal:'v2_p1',secondary:'v1_p3'},
  {order:2,hierarchy:3,durationSeconds:6.249,principal:'v2_p1'},
  {order:3,hierarchy:2,durationSeconds:4.242,principal:'v2_p1',secondary:'v1_p4'}]},
 {code:'v3_p5_f1',appliedPoint:'v3_p5',k:1,n:4,responses:[
  {order:1,hierarchy:1,durationSeconds:10.496,principal:'v3_p4'},
  {order:2,hierarchy:3,durationSeconds:16.936,principal:'v1_p1',secondary:'v3_p4'},
  {order:3,hierarchy:2,durationSeconds:14.059,principal:'v3_p2'}]}
];
const r=calculateLifenergyV2({fractals:applied,timingSource:'measured',sourceId:'A23_WAVES'});
const shape=buildLifenergyV2WavesGraphic(r);
const labels=[],circles=[];
function walk(n){
 if(Array.isArray(n)){n.forEach(walk);return;}
 if(!n||typeof n!=='object')return;
 if(n.type==='text')labels.push({text:String(n.props.children??''),x:Number(n.props.x),
   y:Number(n.props.y),size:Number(n.props.fontSize)});
 if(n.type==='circle'&&Number(n.props.r)>=1&&Number(n.props.cx)>=70&&
    Number(n.props.cx)<=510&&Number(n.props.cy)>=168&&Number(n.props.cy)<=502){
   circles.push({x:Number(n.props.cx),y:Number(n.props.cy),r:Number(n.props.r)});
 }
 walk(n.props?.children);
}
walk(shape);
const points=r.points.filter(p=>p.measuredPct>1e-12);
const expected=new Set(points.map(p=>p.name));
const a=labels.filter(l=>expected.has(l.text)&&l.size===13&&
  l.x>=70&&l.x<=575&&l.y>=168&&l.y<=502);
assert.equal(a.length,points.length,'Todos os pontos A23 devem ser rotulados no painel A');
assert.equal(new Set(a.map(l=>l.text)).size,a.length,'Sem duplicar rótulos');
assert.equal(circles.length,points.length,'Uma bolha para cada ponto revelado no painel A');
const components=[];
for(const fractal of r.fractals)for(const answer of fractal.responses){
  const ids=[answer.principal,...(answer.secondary?[answer.secondary]:[])];
  for(const id of ids)components.push({id,f:answer.frequency,energy:answer.effectiveEnergy/ids.length});
}
const freq=id=>{
 const cc=components.filter(c=>c.id===id),sum=cc.reduce((n,c)=>n+c.energy,0);
 return sum?cc.reduce((n,c)=>n+c.f*c.energy,0)/sum:0;
};
const maxF=Math.max(140,Math.ceil(Math.max(...points.map(p=>freq(p.id)*100))/20)*20);
const topY=Math.max(8,Math.ceil(Math.max(2,...points.map(p=>p.measuredPct*100))/2)*2);
for(const p of points){
 const xp=70+440*freq(p.id)*100/maxF, yp=168+334*(1-p.measuredPct*100/topY);
 assert.ok(circles.some(c=>Math.abs(c.x-xp)<0.01&&Math.abs(c.y-yp)<0.01),
   'O ponto '+p.name+' deve permanecer nas coordenadas matemáticas reais');
}
for(const [i,x] of circles.entries())for(const y of circles.slice(i+1)){
 assert.ok(Math.hypot(x.x-y.x,x.y-y.y)>=x.r+y.r+0.5,
  'Bolhas sobrepostas em A: '+JSON.stringify(x)+' / '+JSON.stringify(y));
}
assert.ok(labels.some(l=>l.text.includes('coordenadas reais')),'Escala linear deve ser identificada');
const bounds=a.map(l=>({...l,width:Math.max(42,l.text.length*7.5+5)}));
for(const [i,l] of bounds.entries()){
 assert.ok(l.x>=78&&l.x+l.width<=562,'Rótulo horizontalmente visível: '+l.text);
 assert.ok(l.y>=185&&l.y<=493,'Rótulo verticalmente visível: '+l.text);
 for(const m of bounds.slice(i+1)){
  const collision=l.x<m.x+m.width+6&&l.x+l.width+6>m.x&&
     l.y-13<m.y+5&&l.y+5>m.y-13;
  assert.ok(!collision,'Sobreposição entre '+l.text+' e '+m.text);
 }
}
for(const name of ['Relação consigo','Relação com o outro','Relação com o todo'])
 assert.ok(labels.some(l=>l.text===name),'Campo sem onda resultante: '+name);
const stats=labels.filter(l=>/^A \d+%  ·  f×100 \d+$/.test(l.text));
assert.equal(stats.length,9,'Nove valores legíveis no painel B');
assert.ok(stats.every(l=>l.x===1074),'Números alinhados fora das ondas');
const wavePaths=[];
function findPaths(n){
 if(Array.isArray(n)){n.forEach(findPaths);return;}
 if(!n||typeof n!=='object')return;
 if(n.type==='path'&&typeof n.props.d==='string'&&n.props.d.startsWith('M748,'))
  wavePaths.push(n.props.d);
 findPaths(n.props?.children);
}
findPaths(shape);
assert.equal(wavePaths.length,9,'Nove ondas individuais presentes no painel B');
assert.ok(wavePaths.every(d=>/L958,/.test(d)),'As ondas devem terminar antes da coluna numérica');
console.log('A23 ONDAS: 9 rótulos sem sobreposição, ondas B e três campos C presentes.');
