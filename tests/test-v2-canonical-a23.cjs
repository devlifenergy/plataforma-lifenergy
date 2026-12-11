/** Regressão do motor v2 contra JSON 1.1 e aba 'tempos reais' aprovada. */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {CONNECTION_POINTS}=require('../.build/editorial-check/services/mathV2/matrix.js');
const {responseCitedPointNames,baseOnlyPointNames}=require('../.build/editorial-check/services/reports/lifenergyV2Evidence.js');
const toId=Object.fromEntries(CONNECTION_POINTS.map(p=>[p.name,p.id]));
const cases=[
 {point:'Financeiro',code:'v1_p4_f1',k:1,n:5,rs:[
  [3,16.071,['Financeiro']],[1,5.972,['Profissional']],[2,4.91,['Familiar']]]},
 {point:'Pais',code:'v2_p1_f4',k:4,n:4,rs:[
  [1,7.193,['Pais','Sentimento']],[3,6.249,['Pais']],[2,4.242,['Pais','Financeiro']]]},
 {point:'Princípios éticos',code:'v3_p5_f1',k:1,n:4,rs:[
  [1,10.496,['Processos de vida']],
  [3,16.936,['Físico','Processos de vida']],[2,14.059,['Social']]]},
];
const input={sourceId:'CANONICAL-JSON-v1.1-A23',timingSource:'measured',
 fractals:cases.map(f=>({code:f.code,appliedPoint:toId[f.point],k:f.k,n:f.n,
  responses:f.rs.map(([hierarchy,durationSeconds,targets],i)=>({
   order:i+1,hierarchy,durationSeconds,
   principal:toId[targets[0]],secondary:targets[1]?toId[targets[1]]:null
  }))}))};
const r=calculateLifenergyV2(input);
const near=(x,y,field)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=4e-8,
 field+': esperado '+y+', obtido '+x);
near(r.referenceSeconds,7.193,'Mediana');
near(r.totalProjected,32.0304413475,'Soma E bruto');
near(r.clarityMean,0.7012810549,'Nitidez');
near(r.measuredFraction,0.3467134767,'Medida');
near(r.synchronyMean,0.8300193544,'Sintonia media');
near(r.transformationMean,0.5555555556,'Transformacao');
near(r.cohesion,0.0989622827,'Coesao');
near(r.harmony,0.7430057963,'Harmonia');
assert.equal(r.dominant.name,'Financeiro');
const expected=[
 ['Financeiro',.0890384043,.0890384043],
 ['Profissional',.0657869148,.0304992079],
 ['Intelectual',.0628446023,0],
 ['Físico',.0686317303,.0240061222],
 ['Sentimento',.0308646447,.0032350034],
 ['Espiritual',.0294711328,0],
 ['Pais',.0640589041,.0360131635],
 ['Parceiros',.054550164,0],
 ['Subordinados',.0636565498,0],
 ['Amigos',.0512064426,0],
 ['Cônjuges',.0286974931,0],
 ['Filhos',.0378373572,0],
 ['Familiar',.0760915505,.0493487549],
 ['Institucional',.0555968636,0],
 ['Processos de vida',.0983586357,.0536793212],
 ['Social',.0629491695,.0296731989],
 ['Princípios éticos',.0312203004,.0312203004],
 ['Finitude',.0291391402,0]
];
assert.equal(r.points.length,18);
assert.deepEqual(responseCitedPointNames(r),[
 'Financeiro','Profissional','Físico','Sentimento','Pais','Familiar',
 'Processos de vida','Social'
],'Oito pontos citados pelas respostas A23');
assert.deepEqual(baseOnlyPointNames(r),['Princípios éticos'],
 'Carta aplicada não equivale a citação da resposta');
assert.deepEqual(r.trail.map(t=>t.pointName),['Parceiros','Intelectual','Institucional']);
assert.deepEqual(['3','6','9'].map(v=>Math.round(r.aggregates.vertex[v].totalPct*100)),[40,27,33]);
assert.deepEqual(['3','6','9'].map(v=>Math.round(r.aggregates.vertex[v].measuredPct*100)),[8,9,17]);
assert.deepEqual(['HE','HD'].map(v=>Math.round(r.aggregates.hemisphere[v].totalPct*100)),[63,37]);
assert.deepEqual(r.points.filter(p=>p.measuredPct>0).sort((a,b)=>b.totalPct-a.totalPct).slice(0,3).map(p=>p.name),
 ['Processos de vida','Financeiro','Familiar']);
for(const [name,e,m] of expected){
 const point=r.points.find(p=>p.name===name);
 assert.ok(point,name+' não encontrado');
 near(point.totalPct,e,name+' E');
 near(point.measuredPct,m,name+' M');
}
for(const [id,total,measured] of [
 ['consigo',.3466374292,.1467787378],
 ['outro',.3000069108,.0360131635],
 ['todo',.3533556599,.1639215754]
]){
 near(r.aggregates.vortex[id].totalPct,total,id+' E');
 near(r.aggregates.vortex[id].measuredPct,measured,id+' M');
}
const rounded=expected.map(([name,e,m])=>[name,Math.round(e*100),Math.round(m*100)]);
assert.equal(rounded[0][1],9,'Arredondamento apenas na apresentação');
console.log('CANONICAL A23 REAL TIMING OK: 18 pontos E/M + 3 campos, 7 indicadores e soma de projeção.');
