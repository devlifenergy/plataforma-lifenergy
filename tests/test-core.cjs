const assert = require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/core.js');
const {CONNECTION_POINTS, buildDistanceMatrix, fibonacci} = require('../.build/matrix.js');
const fr=[
{code:'v1_p3_f1',appliedPoint:'v1_p3',k:1,n:4,responses:[
 {order:1,hierarchy:3,durationSeconds:33,principal:'v1_p5',secondary:'v2_p4'},
 {order:2,hierarchy:2,durationSeconds:27,principal:'v1_p5',secondary:'v3_p2'},
 {order:3,hierarchy:1,durationSeconds:40,principal:'v3_p2',secondary:'v3_p5'}]},
{code:'v2_p3_f2',appliedPoint:'v2_p3',k:2,n:5,responses:[
 {order:1,hierarchy:1,durationSeconds:16,principal:'v3_p4'},
 {order:2,hierarchy:2,durationSeconds:35,principal:'v1_p3'},
 {order:3,hierarchy:3,durationSeconds:28,principal:'v3_p4',secondary:'v3_p1'}]},
{code:'v3_p2_f3',appliedPoint:'v3_p2',k:3,n:4,responses:[
 {order:1,hierarchy:3,durationSeconds:40,principal:'v3_p2'},
 {order:2,hierarchy:1,durationSeconds:48,principal:'v1_p4',secondary:'v1_p5'},
 {order:3,hierarchy:2,durationSeconds:26,principal:'v3_p5'}]}];
const out=calculateLifenergyV2({fractals:fr,timingSource:'simulated',sourceId:'A01'});
console.log(JSON.stringify({reference:out.referenceSeconds,perFractal:out.fractals.map(f=>({P:f.P,F:f.fib,synchrony:f.synchrony,factor:f.factor,transformation:f.transformation,energy:f.responses.map(r=>r.effectiveEnergy)})),sumM:out.totalRevealed,sumE:out.totalProjected,measure:out.measuredFraction,clarity:out.clarityMean,transformation:out.transformationMean,aggregates:out.aggregates,dominant:out.dominant,trail:out.trail,points:out.points.filter(p=>p.revealed>0).map(p=>({id:p.id,m:p.revealed,cl:p.clarity,E:p.totalEnergy}))},null,2));
assert.equal(out.referenceSeconds,33);
assert.ok(Math.abs(out.totalRevealed-12.171)<0.002,'A01 energia revelada');
assert.ok(Math.abs(out.totalProjected-40.867)<0.002,'A01 energia projetada');
assert.ok(Math.abs(out.measuredFraction-.298)<0.0005,'A01 parcela medida');
assert.ok(Math.abs(out.clarityMean-.629)<0.0005,'A01 nitidez média');
assert.ok(Math.abs(out.aggregates.vortex.todo.totalPct-.410)<0.001,'A01 campo Todo');
const reversed = structuredClone(fr);
reversed[0].responses.reverse();
const reversedOutput = calculateLifenergyV2({fractals:reversed,timingSource:'simulated',sourceId:'A01-reversed-array'});
assert.ok(Math.abs(reversedOutput.totalProjected-out.totalProjected)<1e-9,'Ordem explícita prevalece sobre ordem do array');
assert.throws(()=>calculateLifenergyV2({fractals:[{...fr[0],responses:fr[0].responses.map(x=>({...x,durationSeconds:0}))}],timingSource:'measured'}),/Tempo de escrita/);

assert.equal(out.points.length,18);
assert.ok(Math.abs(out.points.reduce((a,p)=>a+p.totalPct,0)-1)<1e-12);
assert.deepEqual(out.fractals.map(f=>Math.round(f.transformation*100)),[0,100,33]);
assert.ok(Math.abs(out.transformationMean-4/9)<1e-12);
assert.ok(Math.abs(out.fractals[0].factor-0.979)<0.01);
assert.ok(Math.abs(out.fractals[2].factor-0.791)<0.01);
assert.equal(fibonacci(6),8);
const d=buildDistanceMatrix();
assert.equal(d[CONNECTION_POINTS.findIndex(p=>p.id==='v1_p4')][CONNECTION_POINTS.findIndex(p=>p.id==='v2_p1')],1);
assert.equal(d[CONNECTION_POINTS.findIndex(p=>p.id==='v1_p5')][CONNECTION_POINTS.findIndex(p=>p.id==='v1_p3')],2);
console.log('SMOKE PASS');
