'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  prepareReviewedCalculation,
  calculateReviewedExperimentalV2,
  CODING_SCHEMA_VERSION,
  CODEBOOK_VERSION,
} = require('../.build/etapa2b/services/mathV2/reviewedCoding.js');
const { auditFractalMatrix } = require('../.build/etapa2b/services/mathV2/matrixAdapter.js');

const meta = () => ({
  capture: 'client_focus_time',
  first: {first_input_at:'2026-12-08T21:00:00.000Z',last_input_at:'2026-12-08T21:00:04.000Z',input_count:5,interrupted:false},
  second:{first_input_at:'2026-12-08T21:00:05.000Z',last_input_at:'2026-12-08T21:00:09.000Z',input_count:4,interrupted:false},
  third: {first_input_at:'2026-12-08T21:00:10.000Z',last_input_at:'2026-12-08T21:00:15.000Z',input_count:6,interrupted:false},
});
// DADOS SINTÉTICOS. Nenhuma decisão abaixo representa codificação real aprovada.
const rows = [
  {position:1,vortex:'v1',connection_point:'v1_p3',fractal_code:'v1_p3_f1',hierarchy_1:1,hierarchy_2:3,hierarchy_3:2,response_1_duration_ms:10000,response_2_duration_ms:18000,response_3_duration_ms:16000},
  {position:2,vortex:'v2',connection_point:'v2_p4',fractal_code:'v2_p4_f2',hierarchy_1:1,hierarchy_2:2,hierarchy_3:3,response_1_duration_ms:12000,response_2_duration_ms:9000,response_3_duration_ms:45000},
  {position:3,vortex:'v3',connection_point:'v3_p6',fractal_code:'v3_p6_f2',hierarchy_1:2,hierarchy_2:1,hierarchy_3:3,response_1_duration_ms:29000,response_2_duration_ms:17000,response_3_duration_ms:14000},
].map(r=>({...r,timing_capture_version:'focus_elapsed_v1',response_timing_metadata:meta()}));
const decision = (fractalPosition, responseOrder) => ({
  fractalPosition,responseOrder,
  principal: 'v1_p5',secondary: responseOrder === 1 ? 'v2_p4' : null,
  rationale: 'Atribuicao ficticia somente para teste automatizado',
  confidence:'alta',codebookVersion:CODEBOOK_VERSION,
  coderRef:'coder-synthetic',reviewerRef:'reviewer-synthetic',
  reviewedAt:'2026-12-08T21:30:00.000Z',status:'approved',
});
const approvals = rows.flatMap(r=>[1,2,3].map(o=>decision(r.position,o)));
const beforeRows = structuredClone(rows);
const beforeApprovals = structuredClone(approvals);

const noApproval = prepareReviewedCalculation(rows, [], 'sandbox-synthetic-case');
assert.equal(noApproval.readyForExperimentalCalculation, false);
assert.equal(noApproval.calculationInput,null);
assert.equal(noApproval.issues.filter(i=>i.code==='CODING_MISSING').length,9);
assert.throws(()=>calculateReviewedExperimentalV2(noApproval),/bloqueado/);

const result = prepareReviewedCalculation([...rows].reverse(), [...approvals].reverse(),'sandbox-synthetic-case');
assert.equal(result.schemaVersion,CODING_SCHEMA_VERSION);
assert.equal(result.readyForExperimentalCalculation,true, JSON.stringify(result.issues));
assert.equal(result.calculationInput.timingSource,'measured');
assert.equal(result.calculationInput.sourceId,'sandbox-synthetic-case');
assert.deepEqual(result.calculationInput.fractals.map(f=>f.code),['v1_p3_f1','v2_p4_f2','v3_p6_f2']);
assert.deepEqual(result.calculationInput.fractals.map(f=>[f.k,f.n]),[[1,4],[2,5],[2,6]]);
assert.deepEqual(result.calculationInput.fractals[0].responses.map(r=>r.hierarchy),[1,3,2]);
assert.deepEqual(result.calculationInput.fractals[0].responses.map(r=>r.durationSeconds),[10,18,16]);
assert.deepEqual(result.calculationInput.fractals[0].responses.map(r=>r.order),[1,2,3]);
assert.deepEqual(rows,beforeRows, 'Nao modificar observacoes');
assert.deepEqual(approvals,beforeApprovals,'Nao modificar decisoes');
const calculated = calculateReviewedExperimentalV2(result);
assert.equal(calculated.status,'experimental_not_approved_for_reports');
assert.equal(calculated.result.timingSource,'measured');
assert.equal(calculated.result.fractals.length,3);
assert.ok(calculated.result.referenceSeconds>0);
assert.ok(Number.isFinite(calculated.result.measuredFraction));

function failWith(edit, expectedCode) {
  const data=structuredClone(approvals);
  edit(data);
  const r=prepareReviewedCalculation(rows,data,'sandbox-synthetic-case');
  assert.equal(r.readyForExperimentalCalculation,false,expectedCode);
  assert.equal(r.calculationInput,null);
  assert.ok(r.issues.some(i=>i.code===expectedCode),JSON.stringify(r.issues));
}
failWith(a=>a.pop(),'CODING_MISSING');
failWith(a=>a.push(structuredClone(a[0])),'CODING_DUPLICATED');
failWith(a=>a[0].principal='v9_p1','CODING_POINT_INVALID');
failWith(a=>a[0].secondary=a[0].principal,'CODING_POINT_INVALID');
failWith(a=>a[0].rationale='curto','CODING_RATIONALE_MISSING');
failWith(a=>a[0].confidence='incerta','CODING_CONFIDENCE_INVALID');
failWith(a=>a[0].codebookVersion='experimental_v0','CODING_CODEBOOK_INVALID');
failWith(a=>a[0].status='draft','CODING_APPROVAL_MISSING');
failWith(a=>a[0].reviewerRef=a[0].coderRef,'CODING_REVIEW_INVALID');
failWith(a=>a[0].reviewedAt='not a date','CODING_REVIEW_INVALID');
failWith(a=>a[0].fractalPosition=5,'CODING_EXTRA');
const badTiming=structuredClone(rows);
badTiming[1].response_timing_metadata.third.interrupted=true;
assert.ok(prepareReviewedCalculation(badTiming,approvals,'sandbox-synthetic-case').issues.some(x=>x.code==='TIMING_AUDIT_FAILED'));
const notCatalog=structuredClone(rows);
notCatalog[0].fractal_code='v1_p3_f6'; // formato sintático válido, mas fractal inexistente na matriz
assert.ok(prepareReviewedCalculation(notCatalog,approvals,'sandbox-synthetic-case').issues.some(x=>x.code==='APPLIED_FRACTAL_INVALID'));
assert.ok(prepareReviewedCalculation(rows,approvals,'').issues.some(x=>x.code==='SOURCE_REFERENCE_INVALID'));

// Regressão ESTRUTURAL dos 29 relatórios: apenas hierarquias, sem texto, CPF, tempos ou decisões.
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/historical29-hierarchies.json'),'utf8'));
const histogram = [0,0,0,0];
let countFractals=0, countResponses=0;
assert.equal(fixture.cases.length,29);
for(const c of fixture.cases){
  assert.ok(c.hierarchies.length>=1 && c.hierarchies.length<=3);
  countFractals+=c.hierarchies.length;
  for (const h of c.hierarchies){
    assert.deepEqual([...h].sort(), ['1','2','3']);
    const transformation = [...h].reduce((n,chr,i,arr)=>n+arr.slice(i+1).filter(x=>Number(chr)<Number(x)).length,0);
    histogram[transformation]++;
    countResponses+=3;
  }
}
assert.equal(countFractals,65);
assert.equal(countResponses,195);
assert.deepEqual(histogram,[23,18,14,10]);
const catalog=auditFractalMatrix();
assert.equal(catalog.points,18);
assert.equal(catalog.fractals,81);
assert.equal(catalog.ready,true);
console.log('ETAPA 2B PASS | 18 pontos, 81 fractais | 29 relatorios, 65 fractais e 195 hierarquias | bloqueios supervisionados OK');
