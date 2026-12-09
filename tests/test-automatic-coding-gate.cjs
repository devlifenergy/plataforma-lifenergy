/* Offline / no API / no SQL / no data from a real assessed person. */
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const {AUTOMATIC_CODING_SCHEMA,validateAutomaticBatch,isGroundedEvidence}=require(path.join(root,'.build','automatic-v2','automaticCodingGate.js'));
const ids=Array.from({length:3},(_,v)=>Array.from({length:6},(_,p)=>`v${v+1}_p${p+1}`)).flat();
const observations=[
  {fractalPosition:1,responseOrder:1,text:'Apoio dos meus amigos',justification:'Tenho amizades duradouras'},
  {fractalPosition:1,responseOrder:2,text:'Planejar meu futuro financeiro',justification:'Busco estabilidade para minha família'},
  {fractalPosition:1,responseOrder:3,text:'Aprender com livros',justification:'O estudo é minha prioridade'},
];
const decisions=[
  {fractalPosition:1,responseOrder:1,principal:'v2_p4',secondary:null,evidence:'meus amigos',rationale:'O vínculo descrito é uma relação de amizade.',confidence:'alta',outcome:'coded'},
  {fractalPosition:1,responseOrder:2,principal:'v1_p4',secondary:'v3_p1',evidence:'estabilidade para minha família',rationale:'Recursos e família foram citados de forma distinta.',confidence:'media',outcome:'coded'},
  {fractalPosition:1,responseOrder:3,principal:'v1_p6',secondary:null,evidence:'Aprender com livros',rationale:'O foco é o aprendizado e desenvolvimento.',confidence:'alta',outcome:'coded'},
];
const classify=x=>validateAutomaticBatch(observations,{schemaVersion:AUTOMATIC_CODING_SCHEMA,decisions:x},ids);
let checked=0;
function test(name,fn){fn();console.log('PASS | '+name);checked++;}
test('catalogo 18, validacao 3 respostas e evidencias literais',()=>assert.equal(classify(decisions).acceptedForExperiment,true));
test('acentos e maiusculas em evidencia',()=>assert.equal(isGroundedEvidence('AMIZADES DURADOURAS',observations[0]),true));
test('nao aceita classificacoes arbitrarias',()=>{const p=structuredClone(decisions);p[0].principal='v4_p99';assert.equal(classify(p).acceptedForExperiment,false);});
test('nao aceita alvos principal/secundario iguais',()=>{const p=structuredClone(decisions);p[1].secondary=p[1].principal;assert.equal(classify(p).acceptedForExperiment,false);});
test('nao aceita evidencia inventada',()=>{const p=structuredClone(decisions);p[0].evidence='evidencia inexistente';assert.ok(classify(p).issues.some(i=>i.code==='EVIDENCE_NOT_GROUNDED'));});
test('nao aceita baixa confianca',()=>{const p=structuredClone(decisions);p[1].confidence='baixa';assert.ok(classify(p).issues.some(i=>i.code==='CONFIDENCE_LOW'));});
test('nao aceita incerteza como se fosse codigo aprovado',()=>{const p=structuredClone(decisions);p[0]={...p[0],outcome:'uncertain',principal:null,secondary:null,evidence:'',confidence:'baixa'};assert.ok(classify(p).issues.some(i=>i.code==='UNCERTAIN'));});
test('nao aceita classificacao incompleta',()=>{assert.ok(classify(decisions.slice(0,2)).issues.some(i=>i.code==='DECISION_MISSING'));});
test('nao aceita classificacao duplicada',()=>{assert.ok(classify([...decisions,decisions[1]]).issues.some(i=>i.code==='DECISION_DUPLICATED'));});
test('nao aceita resposta fora do formulario',()=>{const p=structuredClone(decisions);p[0].responseOrder=8;assert.ok(classify(p).issues.some(i=>i.code==='DECISION_EXTRA'));});
test('nao aceita saida fora do contrato',()=>{assert.ok(validateAutomaticBatch(observations,{schemaVersion:'unknown'},ids).issues.some(i=>i.code==='SCHEMA_INVALID'));});
console.log(`ETAPA 2C AUTO | ${checked} verificacoes deterministicas aprovadas | SEM API, SQL ou publicacao`);
