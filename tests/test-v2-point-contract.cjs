const assert = require('node:assert/strict');
const {canonicalizeAutomaticPointLabels}=require('../.build/coding-contract/codingPointContract.js');
const p=[
 ['v1_p4','Financeiro'],['v1_p5','Profissional'],['v1_p6','Intelectual'],
 ['v1_p1','Físico'],['v1_p3','Sentimento'],['v1_p2','Espiritual'],
 ['v2_p1','Pais'],['v2_p6','Parceiros'],['v2_p5','Subordinados'],
 ['v2_p4','Amigos'],['v2_p2','Cônjuges'],['v2_p3','Filhos'],
 ['v3_p1','Familiar'],['v3_p3','Institucional'],['v3_p4','Processos de vida'],
 ['v3_p2','Social'],['v3_p5','Princípios éticos'],['v3_p6','Finitude'],
].map(([id,name])=>({id,name}));
const example={schemaVersion:'lifenergy_v2_automatic_experimental_v1', decisions:p.map((x,i)=>({fractalPosition:Math.floor(i/6)+1,responseOrder:i%3+1, principal:x.name,secondary:null,rationale:'Motivo original',evidence:'Trecho original',outcome:'coded',confidence:'alta'}))};
const converted=canonicalizeAutomaticPointLabels(example,p);
assert.deepEqual(converted.decisions.map(d=>d.principal),p.map(x=>x.id));
assert.deepEqual(converted.decisions.map(d=>d.secondary),p.map(()=>null));
assert.deepEqual(example.decisions.map(d=>d.principal),p.map(x=>x.name),'sem mutar resposta OpenAI');
const mixed=canonicalizeAutomaticPointLabels({decisions:[{principal:' PRINCiPIOS ETICOS ',secondary:'  Amigos  '},{principal:'v1_p4',secondary:'inexistente'},{principal:'Social + Amigos',secondary:null},{principal:null,secondary:null}]},p);
assert.equal(mixed.decisions[0].principal,'v3_p5');
assert.equal(mixed.decisions[0].secondary,'v2_p4');
assert.equal(mixed.decisions[1].principal,'v1_p4');
assert.equal(mixed.decisions[1].secondary,'inexistente','rejeitar no gate, jamais adivinhar');
assert.equal(mixed.decisions[2].principal,'Social + Amigos','não adivinhar pontos compostos');
assert.equal(mixed.decisions[3].principal,null,'incerteza não preenchida');
assert.throws(()=>canonicalizeAutomaticPointLabels(example,p.slice(1)),/18 pontos/);
assert.throws(()=>canonicalizeAutomaticPointLabels(example,[...p.slice(0,17),{id:'v3_p6',name:'Financeiro'}]),/ambíguos/);
console.log('V2 POINT CONTRACT: 18 rótulos mapeados; entradas ambíguas/externas continuam rejeitadas; sem API nem dados pessoais.');
