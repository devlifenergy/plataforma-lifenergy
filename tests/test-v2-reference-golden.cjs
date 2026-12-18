/* Caso de referencia LFE-27AD2D87C0: apenas IDs, tempos e hierarquias, sem PII. */
const assert=require('node:assert/strict');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {buildRegisteredCodingBatch}=require('../.build/editorial-check/services/mathV2/registeredCodingSource.js');
const fractals=[
 {code:'v1_p3_f1',appliedPoint:'v1_p3',k:1,n:4,
  responses:[[1,9726,'v1_p5','v3_p2'],[3,14288,'v1_p1','v3_p2'],[2,11867,'v1_p3','v3_p4']]},
 {code:'v2_p4_f2',appliedPoint:'v2_p4',k:2,n:5,
  responses:[[1,13965,'v1_p1','v2_p4'],[2,9334,'v2_p4',null],[3,67276,'v2_p4','v3_p4']]},
 {code:'v3_p6_f2',appliedPoint:'v3_p6',k:2,n:6,
  responses:[[2,59956,'v3_p6','v3_p2'],[1,16528,'v3_p2','v3_p1'],[3,14136,'v1_p3','v3_p6']]},
];
const input={sourceId:'REFERENCE-NUMERIC-ONLY',timingSource:'measured',fractals:fractals.map(f=>({
 code:f.code,appliedPoint:f.appliedPoint,k:f.k,n:f.n,
 responses:f.responses.map(([hierarchy,duration,principal,secondary],i)=>({
  order:i+1,hierarchy,durationSeconds:duration/1000,principal,secondary
 }))
}))};
const r=calculateLifenergyV2(input);
const close=(real,expected,key,tolerance=0.00045)=>
 assert.ok(Math.abs(real-expected)<=tolerance,key+' esperado '+expected+' obtido '+real);
close(r.aggregates.vortex.consigo.totalPct,.3204,'Consigo');
close(r.aggregates.vortex.outro.totalPct,.2909,'Outro');
close(r.aggregates.vortex.todo.totalPct,.3887,'Todo');
close(r.measuredFraction,.3336,'Energia medida');
close(r.clarityMean,.6715,'Nitidez');
for(const [field,val] of Object.entries({consigo:.122535,outro:.062367,todo:.148657}))
  close(r.aggregates.vortex[field].measuredPct,val,'Revelado '+field,0.00008);
for(const [vertex,val] of Object.entries({'3':.367411,'6':.384169,'9':.248420}))
  close(r.aggregates.vertex[vertex].totalPct,val,'Vértice '+vertex,0.00008);
for(const [vertex,val] of Object.entries({'3':.046575,'6':.234436,'9':.052547}))
  close(r.aggregates.vertex[vertex].measuredPct,val,'Vértice medido '+vertex,0.00008);
for(const [half,val] of Object.entries({HE:.494209,HD:.505791}))
  close(r.aggregates.hemisphere[half].totalPct,val,'Hemisfério '+half,0.00008);
for(const [half,val] of Object.entries({HE:.054415,HD:.279143}))
  close(r.aggregates.hemisphere[half].measuredPct,val,'Hemisfério medido '+half,0.00008);
assert.equal(r.points.filter(x=>x.revealed>0).length,8,'Oito pontos ativados no caso');

close(r.transformationMean,.7777777777777778,'Transformação',1e-9);
assert.equal(r.referenceSeconds,14.136,'Mediana das 9 respostas');
assert.equal(r.numericalMethod.synchronySamples,2000,'Amostragem de referencia');
const rows=fractals.map((f,i)=>({
 position:i+1,
 response_1:'Resposta numero um',response_2:'Resposta numero dois',response_3:'Resposta numero tres',
 justification_1:'Justificativa para um',justification_2:'Justificativa para dois',
 justification_3:'Justificativa para tres'
}));
rows[0].presented_activity='Que sentimentos você acha que as pessoas sentem por você?';
rows[0].response_1='Bem sucedido.';
rows[0].justification_1='Acredito que as pessoas me veem como uma pessoa de sucesso.';
const codes=fractals.flatMap((f,i)=>f.responses.map((rr,j)=>({
 fractal_position:i+1,response_order:j+1,principal:rr[2],secondary:rr[3],
 rationale:'A codificacao de referencia foi registrada e submetida pelo aplicador.',
 confidence:'alta',status:'submitted',codebook_version:'lifenergy_codebook_v1',
})));
const sourceCodings=codes.map((d,i)=>i===0?{...d,principal:'v1_p4'}:d);
const saved=buildRegisteredCodingBatch(rows,sourceCodings);
assert.equal(saved.decisions.length,9,'Todas as classificacoes registradas');
assert.equal(sourceCodings[0].principal,'v1_p4','Original Financeiro preservado');
assert.equal(saved.decisions[0].principal,'v1_p5','Resultado do processamento Profissional');
assert.equal(saved.decisions[0].secondary,'v3_p2','Social preservado');
assert.ok(saved.decisions[0].rationale.includes('Calibracao contextual'));
const financialRows=rows.map(r=>({...r}));
financialRows[0].justification_1='Ganhei muito dinheiro, com grandes investimentos e patrimônio.';
const savedFinancial=buildRegisteredCodingBatch(financialRows,sourceCodings);
assert.equal(savedFinancial.decisions[0].principal,'v1_p4',
  'Financeiro deve ser mantido quando há evidências de recursos');
const approvedSource=sourceCodings.map((x,i)=>i===0?{...x,status:'approved'}:x);
const savedApproved=buildRegisteredCodingBatch(rows,approvedSource);
assert.equal(savedApproved.decisions[0].principal,'v1_p4',
  'Não modificar automaticamente registros aprovados por revisor');
assert.deepEqual(saved.decisions.map(d=>[d.principal,d.secondary]),
  codes.map(d=>[d.principal,d.secondary]),'Nenhum codigo foi trocado pela IA');
const calculatedFromRegistered=calculateLifenergyV2({
  ...input,
  fractals:input.fractals.map((fr,fi)=>({
    ...fr,
    responses:fr.responses.map((rr,ri)=>({
      ...rr,principal:saved.decisions[fi*3+ri].principal,
      secondary:saved.decisions[fi*3+ri].secondary
    }))
  }))
});
close(calculatedFromRegistered.aggregates.vortex.consigo.totalPct,.3204,'Consigo apos ajuste');
close(calculatedFromRegistered.aggregates.vortex.outro.totalPct,.2909,'Outro apos ajuste');
close(calculatedFromRegistered.aggregates.vortex.todo.totalPct,.3887,'Todo apos ajuste');
assert.equal(buildRegisteredCodingBatch(rows,[]),null,'Sem codificacao registrada, IA pode classificar');
assert.throws(()=>buildRegisteredCodingBatch(rows,codes.slice(0,8)),/INCOMPLETE/);
assert.throws(()=>buildRegisteredCodingBatch(rows,[...codes.slice(0,8),{...codes[8],status:'draft'}]),/STATUS/);
console.log('REFERENCIA NUMERICA V2 OK: 32/29/39; F1/R1 Financeiro -> Profissional apenas no cálculo; registro preservado.');
