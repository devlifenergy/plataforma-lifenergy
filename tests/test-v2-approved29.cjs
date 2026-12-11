/* Regressão da base homologada de 29 casos, com respostas sintéticas/curtas. */
const assert=require('node:assert/strict');
const {auditApproved29Data,resolveApproved29Codings,overlayApproved29,approved29Fingerprint}=
 require('../.build/editorial-check/services/mathV2/approved29Lookup.js');
const {APPROVED29_CASES,APPROVED29_ROWS}=require('../.build/editorial-check/services/mathV2/approved29Data.js');
const audit=auditApproved29Data();
assert.deepEqual(audit,{cases:29,responses:195,ambiguousTexts:1,valid:true});
assert.equal(APPROVED29_CASES.length,29);
assert.equal(APPROVED29_ROWS.length,195);
assert.equal(approved29Fingerprint(' abc '),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
const buildRows=(codes,responses)=>codes.map((code,p)=>({
  position:p+1,fractal_code:code,presented_activity:'Atividade',
  response_1:responses[p][0],response_2:responses[p][1],response_3:responses[p][2],
  justification_1:'A explicação informada nesta aplicação.',
  justification_2:'A explicação informada nesta aplicação.',
  justification_3:'A explicação informada nesta aplicação.',
}));
const a23=buildRows(['v1_p4_f1','v2_p1_f4','v3_p5_f1'],[
 ['Investimentos','Novos negócios','Família'],
 ['Amorosa','Cuidadosa','Dedicada'],
 ['Um guia de destinos específicos',
  'Uma lista de experiências incluindo lugares para treinos',
  'Lugares e pessoas para gerar novas conexões']
]);
for(const code of ['LFE-17F3CD4847',null]){
 const found=resolveApproved29Codings(a23,code);
 assert.equal(found.matched,9,'A23: todas as nove decisões homologadas');
 assert.equal(found.caseId,'A23');
 assert.deepEqual(found.decisions.map(x=>[x.principal,x.secondary]),[
  ['v1_p4',null],['v1_p5',null],['v3_p1',null],
  ['v2_p1','v1_p3'],['v2_p1',null],['v2_p1','v1_p4'],
  ['v3_p4',null],['v1_p1','v3_p4'],['v3_p2',null]
 ]);
}
const preserved=resolveApproved29Codings(a23,'LFE-17F3CD4847');
const changed=overlayApproved29({
  schemaVersion:preserved.schemaVersion,
  decisions:preserved.decisions.map(d=>({...d,principal:'v1_p6',secondary:'v3_p4'}))
},preserved);
assert.deepEqual(changed.decisions,preserved.decisions,'OpenAI não altera a base homologada');
const a04=buildRows(['v2_p4_f4'],[['Amigo','Inteligente','Bondoso']]);
const a05=buildRows(['v2_p4_f4'],[['Inteligente','Divertida','Justa']]);
const a09=buildRows(['v2_p4_f4'],[['dedicada','estilosa','inteligente']]);
const picks=[
 [a04,'LFE-AE6194142E',null],
 [a05,'LFE-FF1060E90F','v3_p2'],
 [a09,'LFE-CFDB447BDB','v1_p3'],
];
for(const [rows,code,secondary] of picks){
 const found=resolveApproved29Codings(rows,code);
 const d=found.decisions.find(x=>x.principal==='v1_p6');
 assert.ok(d,'Intelectual deve ser o ponto principal para Inteligente');
 assert.equal(d.secondary,secondary,
  'Secundário da mesma palavra varia com o caso — nunca misturar');
}
const onlyAmbig=buildRows(['v2_p4_f4'],[['Inteligente','Resposta desconhecida','Outra resposta desconhecida']]);
assert.equal(resolveApproved29Codings(onlyAmbig,null).decisions.length,0,
 'Palavra ambígua sem jornada e contexto não recebe secundário inventado');
const context=resolveApproved29Codings(a04,null);
assert.equal(context.caseId,'A04');
assert.equal(context.matched,3);
const modified=buildRows(['v1_p4_f1'],[['Investimentos não realizados','Novo negócio imaginário','Família']]);
const x=resolveApproved29Codings(modified,'LFE-17F3CD4847');
assert.equal(x.matched,1,'Jornada conhecida não autoriza resposta histórica alterada');
console.log('APROVADOS 29 OK: 195 respostas, 29 casos, conflito Inteligente, A23 e sobreposição protegidos.');
