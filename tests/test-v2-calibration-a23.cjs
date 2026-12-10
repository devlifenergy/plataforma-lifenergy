/* Verificação matemática do caso A23, conforme JSON de referência (tempos reais, rótulos fixados). Não chama OpenAI nem Supabase. Requer compilação de services/mathV2 para .build/mathV2/ */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/mathV2/core.js');
const fr=[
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
 {order:3,hierarchy:2,durationSeconds:14.059,principal:'v3_p2'}]},
];
const r=calculateLifenergyV2({fractals:fr,timingSource:'measured',sourceId:'A23_REFERENCE_JSON'});
const close=(a,b,name)=>assert.ok(Math.abs(a-b)<=7e-7,name+' recebeu '+a+' e esperava '+b);
assert.equal(r.numericalMethod.synchronySamples,2000);
close(r.referenceSeconds,7.193,'mediana');
close(r.measuredFraction,.346713,'medida');
close(r.clarityMean,.701281,'nitidez');
close(r.transformationMean,.555556,'transformacao');
for(const [i,v] of [.939531,.680262,.870265].entries())close(r.fractals[i].synchrony,v,'sintonia fractal '+i);
for(const [v,n] of Object.entries({consigo:.346637,outro:.300007,todo:.353356}))close(r.aggregates.vortex[v].totalPct,n,'vortice '+v);
for(const [v,n] of Object.entries({'3':.400794,'6':.273570,'9':.325636}))close(r.aggregates.vertex[v].totalPct,n,'vertice '+v);
for(const [v,n] of Object.entries({HE:.629983,HD:.370017}))close(r.aggregates.hemisphere[v].totalPct,n,'lado '+v);
assert.equal(r.dominant.id,'v1_p4');
assert.equal(r.points.length,18);
console.log('A23 JSON V4: calculos numericos homologados reproduzidos.');
