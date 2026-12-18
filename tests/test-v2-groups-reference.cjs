/* Regressão dos agrupamentos TRANSVERSAIS aprovados do caso A23. */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {buildV2GroupFrames,alignV2NarrativeGroups,groupDescriptor}=
 require('../.build/editorial-check/services/reports/lifenergyV2Groups.js');
const applied=[
 {code:'v1_p4_f1',appliedPoint:'v1_p4',k:1,n:5,responses:[
  {order:1,hierarchy:3,durationSeconds:16.071,principal:'v1_p4',secondary:null},
  {order:2,hierarchy:1,durationSeconds:5.972,principal:'v1_p5',secondary:null},
  {order:3,hierarchy:2,durationSeconds:4.91,principal:'v3_p1',secondary:null}]},
 {code:'v2_p1_f4',appliedPoint:'v2_p1',k:4,n:4,responses:[
  {order:1,hierarchy:1,durationSeconds:7.193,principal:'v2_p1',secondary:'v1_p3'},
  {order:2,hierarchy:3,durationSeconds:6.249,principal:'v2_p1',secondary:null},
  {order:3,hierarchy:2,durationSeconds:4.242,principal:'v2_p1',secondary:'v1_p4'}]},
 {code:'v3_p5_f1',appliedPoint:'v3_p5',k:1,n:4,responses:[
  {order:1,hierarchy:1,durationSeconds:10.496,principal:'v3_p4',secondary:null},
  {order:2,hierarchy:3,durationSeconds:16.936,principal:'v1_p1',secondary:'v3_p4'},
  {order:3,hierarchy:2,durationSeconds:14.059,principal:'v3_p2',secondary:null}]},
];
const result=calculateLifenergyV2({timingSource:'measured',fractals:applied});
const rows=applied.map((fr,i)=>({
 position:i+1,fractal_code:fr.code,presented_activity:'Atividade de exemplo',
 response_1:'Resposta primeira',response_2:'Resposta segunda',response_3:'Resposta terceira',
 justification_1:'Justificativa primeira',justification_2:'Justificativa segunda',
 justification_3:'Justificativa terceira'
}));
const frames=buildV2GroupFrames(rows,result);
assert.equal(frames.length,3);
assert.deepEqual(frames.map(f=>f.position),[1,2,3]);
assert.deepEqual(frames.map(f=>f.calibrated),[false,false,false]);
assert.match(frames[0].intendedFocus,/TRANSVERSAIS/);
const groups=[
  {title:'Prosperidade a serviço da família',points:['Financeiro','Familiar','Pais']},
  {title:'Realização pela experiência',points:['Profissional','Processos de vida']},
  {title:'Corpo, afeto e conexões',points:['Físico','Sentimento','Social']},
].map(g=>({...g,shortText:'Síntese baseada em respostas distintas.',
  force:'Força identificada',attention:'Ponto de atenção',
  analysis:'Análise transversal contextualizada pelo motor e pelos relatos.'}));
const narrative={groups};
const old=JSON.stringify(result);
assert.equal(alignV2NarrativeGroups(narrative,frames),narrative,
 'Nenhuma imposição de agrupamento por ordem dos fractais.');
assert.equal(JSON.stringify(result),old,'Cálculo permanece imutável.');
assert.match(groupDescriptor(groups[0].points),/Consigo.*Outro.*Todo/);
assert.match(groupDescriptor(groups[1].points),/Vértice 3/);
assert.throws(()=>alignV2NarrativeGroups({groups:[
 {...groups[0],points:['Financeiro','Intelectual']},...groups.slice(1)]},frames),/não revelado/);
assert.throws(()=>alignV2NarrativeGroups({groups:[
 groups[0],{...groups[1],title:groups[0].title},groups[2]]},frames),/distintos/);
console.log('GRUPOS TRANSVERSAIS OK: G1, G2, G3 podem atravessar fractais e preservam os cálculos.');
