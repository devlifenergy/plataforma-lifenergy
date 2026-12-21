/**
 * Citações do classificador, sem expor respostas de pessoas reais.
 * A checagem de literalidade do gate não é relaxada.
 */
const assert=require('node:assert/strict');
const {reconcileAutomaticEvidence}=require('../.build/editorial-check/services/mathV2/evidenceReconciliation.js');
const {isGroundedEvidence,validateAutomaticBatch,AUTOMATIC_CODING_SCHEMA}=
 require('../.build/editorial-check/services/mathV2/automaticCodingGate.js');
const {POINT_IDS}=require('../.build/editorial-check/services/mathV2/matrix.js');
const rows=[{
 position:1,response_1:'Que sou desatencioso.',justification_1:'Deixo de ligar e dar atencao mesmo quando posso.',
 response_2:'Eu me preocupo com as pessoas.',justification_2:'Busco acolher minhas amizades.',
 response_3:'Gosto do meu trabalho.',justification_3:'Aprendo coisas novas a cada dia.'
}];
const observations=[1,2,3].map(i=>({fractalPosition:1,responseOrder:i,
 text:rows[0]['response_'+i],justification:rows[0]['justification_'+i]}));
const decision=(i,evidence)=>({
 fractalPosition:1,responseOrder:i,principal:POINT_IDS[0],secondary:null,
 evidence,rationale:'A resposta sustenta a classificação proposta.',confidence:'media',outcome:'coded'
});
const build=(first)=>({schemaVersion:AUTOMATIC_CODING_SCHEMA,
 decisions:[decision(1,first),decision(2,'me preocupo com as pessoas'),decision(3,'Gosto do meu trabalho')]});
const initial=build('Sou desatento e nao dou atencao');
const before=validateAutomaticBatch(observations,initial,POINT_IDS);
assert(before.issues.some(i=>i.code==='EVIDENCE_NOT_GROUNDED'&&i.key==='1:1'),
 'A validação original deve identificar texto parafraseado.');
const repaired=reconcileAutomaticEvidence(rows,initial);
assert.deepEqual(repaired.repairedKeys,['1:1']);
assert.equal(repaired.classification.decisions[0].evidence,rows[0].justification_1);
const after=validateAutomaticBatch(observations,repaired.classification,POINT_IDS);
assert(after.acceptedForExperiment,'Citação recuperada deve passar pelo gate original.');
for(let i=0;i<3;i++){
 const old=initial.decisions[i],updated=repaired.classification.decisions[i];
 for(const k of ['principal','secondary','rationale','confidence','outcome','fractalPosition','responseOrder'])
  assert.deepEqual(updated[k],old[k],k+' foi alterado indevidamente');
 assert(isGroundedEvidence(updated.evidence,observations[i]));
}
const fake=build('Ganhei muito dinheiro com investimentos que nao aparecem no texto');
const reject=reconcileAutomaticEvidence(rows,fake);
assert.deepEqual(reject.repairedKeys,[]);
assert(reject.classification.decisions[0].evidence===fake.decisions[0].evidence);
assert(validateAutomaticBatch(observations,reject.classification,POINT_IDS).issues.some(
 i=>i.code==='EVIDENCE_NOT_GROUNDED'&&i.key==='1:1'
),'Invenção de evidência deve continuar bloqueada.');
const immutable=reconcileAutomaticEvidence(rows,initial,['1:1']);
assert.deepEqual(immutable.repairedKeys,[]);
assert.equal(immutable.classification.decisions[0].evidence,initial.decisions[0].evidence);
assert.equal(reconcileAutomaticEvidence(rows,{}).classification.schemaVersion,undefined);
assert.equal(require('../package.json').version,'1.5.29');
console.log('Evidence reconciliation OK: citação recuperada, invariantes matemáticos e bloqueio de alucinações.');
