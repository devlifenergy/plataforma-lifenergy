/* Teste offline do fluxo 1→2→3→4: sem APIs, credenciais nem dados pessoais. */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {buildLifenergyV2SankeyGraphic}=require('../.build/editorial-check/services/reports/lifenergyV2Charts.js');
const applied=[
 {code:'v1_p3_f1',appliedPoint:'v1_p3',k:1,n:4,responses:[
  {order:1,hierarchy:1,durationSeconds:9.726,principal:'v1_p5',secondary:'v3_p2'},
  {order:2,hierarchy:3,durationSeconds:14.288,principal:'v1_p1',secondary:'v3_p2'},
  {order:3,hierarchy:2,durationSeconds:11.867,principal:'v1_p3',secondary:'v3_p4'}]},
 {code:'v2_p4_f2',appliedPoint:'v2_p4',k:2,n:5,responses:[
  {order:1,hierarchy:1,durationSeconds:13.965,principal:'v1_p1',secondary:'v2_p4'},
  {order:2,hierarchy:2,durationSeconds:9.334,principal:'v2_p4'},
  {order:3,hierarchy:3,durationSeconds:67.276,principal:'v2_p4',secondary:'v3_p4'}]},
 {code:'v3_p6_f2',appliedPoint:'v3_p6',k:2,n:6,responses:[
  {order:1,hierarchy:2,durationSeconds:59.956,principal:'v3_p6',secondary:'v3_p2'},
  {order:2,hierarchy:1,durationSeconds:16.528,principal:'v3_p2',secondary:'v3_p1'},
  {order:3,hierarchy:3,durationSeconds:14.136,principal:'v1_p3',secondary:'v3_p6'}]},
];
const result=calculateLifenergyV2({sourceId:'REFERENCE-SANKEY-GEOMETRY',timingSource:'measured',fractals:applied});
const rows=applied.map((f,i)=>({
  position:i+1,fractal_code:f.code,
  response_1:'Resposta 1',response_2:'Resposta 2',response_3:'Resposta 3'
}));
const graphic=buildLifenergyV2SankeyGraphic(result,rows);
const paths=[],rectangles=[],labels=[];
const walk=n=>{
 if(!n||typeof n!=='object')return;
 if(Array.isArray(n)){n.forEach(walk);return;}
 if(n.type==='path')paths.push(n.props.d);
 if(n.type==='rect')rectangles.push(n.props);
 if(n.type==='text')labels.push(String(n.props.children));
 walk(n.props?.children);
};
walk(graphic);
const bands=paths.map(d=>{
 const a=d.match(/^M([0-9.]+),/);
 const b=d.match(/ L([0-9.]+),/);
 return a&&b?{start:Number(a[1]),end:Number(b[1])}:null;
}).filter(Boolean);
const count=(start,end)=>bands.filter(x=>x.start===start&&x.end===end).length;
assert.ok(count(235,444)>=12,'1→2 deve conectar respostas aos pontos');
assert.equal(count(454,751),result.points.filter(p=>p.revealed>1e-10).length,
 '2→3 deve conectar pontos diretamente ao início do campo');
assert.equal(count(770,896),6,'3→4: 3 bandas de projeção contínuas + 3 núcleos');
assert.equal(bands.filter(x=>x.start===583).length,0,'Impedir antiga lacuna entre 454 e 583');
assert.equal(rectangles.filter(x=>x.x===444&&x.width===10).length,
  result.points.filter(p=>p.revealed>1e-10).length,'Barra do ponto ocupa 444→454');
assert.equal(rectangles.filter(x=>x.x===751&&x.width===19).length,3,
 'Barra de campo ocupa 751→770');
assert.equal(rectangles.filter(x=>x.x===896&&x.width===86).length,3,
 'A projeção começa onde a banda termina');
for(const [part,title] of [
 ['1 · Medida','1'],['2 · Pontos de conexão','2'],
 ['3 · Campo','3'],['4 · Projeção','4']
])assert.ok(labels.includes(part),'Etapa ausente '+title);
for(const value of ['32%','29%','39%','12% revelado','6% revelado','15% revelado'])
 assert.ok(labels.includes(value),'Valor ausente: '+value);
console.log('V2 SANKEY OK: Medida→Pontos→Campo→Projeção conectados sem lacunas; números intactos.');
