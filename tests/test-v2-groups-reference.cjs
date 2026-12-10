/* Casos qualitativos da referência Modelo 4 V4. Nenhuma credencial, PII ou OpenAI.
 * O teste protege o significado dos três grupos, independentemente do estilo da IA.
 */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {buildV2GroupFrames,alignV2NarrativeGroups,groupDescriptor}=
  require('../.build/editorial-check/services/reports/lifenergyV2Groups.js');

const fractals=[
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
  {order:3,hierarchy:3,durationSeconds:14.136,principal:'v1_p3',secondary:'v3_p6'}]}
];
const r=calculateLifenergyV2({sourceId:'SEM-IDENTIFICACAO',
  timingSource:'measured',fractals});
const answers=[
 ['Bem-sucedido.','Uma pessoa com muita energia.','Uma pessoa feliz.'],
 ['Jogar futebol na escola.','Sair com os amigos depois da aula.','Jogar jogos on-line.'],
 ['Haviam muitas pessoas contando histórias.','Muita união em volta da família.',
  'Muita tristeza.']
];
const reasons=[
 ['As pessoas me percebem como alguém de sucesso.','Tenho muita energia.',
  'Acredito que pareço feliz.'],
 ['Jogamos futebol para nos encontrar.','Ficamos juntos depois da aula.',
  'O importante é estar com os amigos.'],
 ['Recordações do falecido.','A união da família ajudou a acolher o luto.',
  'Senti muita tristeza naquele momento.']
];
const rows=fractals.map((f,i)=>({
  position:i+1,fractal_code:f.code,connection_point:f.appliedPoint,
  presented_activity:['Como as pessoas percebem você?','Atividades com amigos','Experiência em velório'][i],
  response_1:answers[i][0],response_2:answers[i][1],response_3:answers[i][2],
  justification_1:reasons[i][0],justification_2:reasons[i][1],justification_3:reasons[i][2],
  hierarchy_1:f.responses[0].hierarchy,hierarchy_2:f.responses[1].hierarchy,
  hierarchy_3:f.responses[2].hierarchy
}));
const frames=buildV2GroupFrames(rows,r);
assert.equal(frames.length,3);
assert.deepEqual(frames.map(g=>g.calibrated),[true,true,true]);
assert.deepEqual(frames.map(g=>g.title),[
  'Vitalidade e expressão','Pertencimento ao grupo','Luto, memória e comunidade'
]);
assert.deepEqual(frames.map(g=>g.points),[
  ['Físico','Sentimento','Social'],
  ['Amigos','Social','Processos de vida'],
  ['Finitude','Sentimento','Social','Familiar']
]);
assert.match(groupDescriptor(1,frames),/Consigo \+ Todo/);
assert.match(groupDescriptor(2,frames),/Outro \+ Todo/);
assert.match(groupDescriptor(3,frames),/Todo \+ Consigo/);
assert.ok(!frames[0].points.includes('Amigos'),'G1 não deve absorver vínculos do F2');
assert.ok(!frames[1].points.includes('Físico'),'G2 prioriza pertencimento, não corpo');
assert.match(frames[1].attention,/mais demorada/,'Hierarquia e tempo da F2 respeitados');
assert.match(frames[2].analysis,/maior hierarquia/,'Tristeza com hierarquia três');
const before=JSON.stringify(r);
const fakeNarrative={groups:[0,1,2].map(i=>({
 title:'G'+(i+1)+' Interpretacao misturada',
 points:['Amigos','Físico','Financeiro'],
 shortText:'Comentário genérico sobre todos os fractais, sem distinguir núcleos.',
 force:'Genérica',attention:'Genérica',analysis:'Genérica'
}))};
const corrected=alignV2NarrativeGroups(fakeNarrative,frames);
assert.deepEqual(corrected.groups.map(g=>g.title),frames.map(f=>f.title));
assert.deepEqual(corrected.groups.map(g=>g.points),frames.map(f=>f.points));
assert.deepEqual(corrected.groups.map(g=>g.analysis),frames.map(f=>f.analysis));
assert.equal(JSON.stringify(r),before,'Cálculo absolutamente inalterado');
assert.deepEqual(fakeNarrative.groups[0].points,['Amigos','Físico','Financeiro'],
 'Não alterar o objeto original da OpenAI');
const changedRows=rows.map(v=>({...v}));
changedRows[1].response_1='Experiência profissional em equipe de projeto';
changedRows[1].response_2='Trabalho em parceria';
changedRows[1].response_3='Organizar novos processos';
changedRows[1].presented_activity='Projeto corporativo';
changedRows[1].justification_1='Conduzir uma reunião';
changedRows[1].justification_2='Definir papéis';
changedRows[1].justification_3='Alinhar prazos';
const other=buildV2GroupFrames(changedRows,r);
assert.equal(other[1].calibrated,false,
 'Sem evidência de convivência/amigos, não impor G2 da referência');
console.log('V2 GRUPOS: G1 vitalidade; G2 pertencimento; G3 luto; nenhum cálculo ou codificação alterado.');
