'use strict';
const assert = require('node:assert/strict');
const { auditMeasuredTiming } = require('../.build/etapa2a/realTimingAudit.js');

// Tempos e hierarquias da aplicação de homologação (sem dados pessoais ou textos).
const base = [
  { position: 1, vortex:'v1', connection_point:'v1_p3', fractal_code:'v1_p3_f1',
    hierarchy_1:1, hierarchy_2:3, hierarchy_3:2,
    response_1_duration_ms:9726, response_2_duration_ms:14288, response_3_duration_ms:11867 },
  { position: 2, vortex:'v2', connection_point:'v2_p4', fractal_code:'v2_p4_f2',
    hierarchy_1:1, hierarchy_2:2, hierarchy_3:3,
    response_1_duration_ms:13965, response_2_duration_ms:9334, response_3_duration_ms:67276 },
  { position: 3, vortex:'v3', connection_point:'v3_p6', fractal_code:'v3_p6_f2',
    hierarchy_1:2, hierarchy_2:1, hierarchy_3:3,
    response_1_duration_ms:59956, response_2_duration_ms:16528, response_3_duration_ms:14136 },
];
function captured(row) {
  const event = i => ({
    first_input_at: '2026-12-09T00:00:00.000Z',
    last_input_at: '2026-12-09T00:00:02.000Z',
    input_count: 1 + i,
    interrupted: false,
  });
  return {
    ...row,
    timing_capture_version:'focus_elapsed_v1',
    response_timing_metadata:{ capture:'client_focus_time',first:event(1),second:event(2),third:event(3) },
  };
}
const rows = base.map(captured);
const original = structuredClone(rows);
const ok = auditMeasuredTiming(rows);
assert.equal(ok.canAnalyzeMeasuredTiming, true);
assert.equal(ok.canCalculateFullV2, false, 'Sem pontos principal/secundário aprovados');
assert.equal(ok.fractalCount,3);
assert.equal(ok.validDurationCount,9);
assert.equal(ok.referenceSeconds,14.136);
assert.equal(ok.durationTotalSeconds,217.076);
assert.deepEqual(ok.issues,[]);
assert.deepEqual(rows,original,'Auditoria não pode modificar entradas');
assert.deepEqual(auditMeasuredTiming(rows.slice().reverse()).referenceSeconds,ok.referenceSeconds);

const interrupt = structuredClone(rows);
interrupt[0].response_timing_metadata.second.interrupted = true;
assert.equal(auditMeasuredTiming(interrupt).canAnalyzeMeasuredTiming,false);
assert.ok(auditMeasuredTiming(interrupt).issues.some(x=>x.code==='INTERRUPTION_REPORTED'));

const missing = structuredClone(rows);
missing[1].response_3_duration_ms = null;
assert.equal(auditMeasuredTiming(missing).canAnalyzeMeasuredTiming,false);
assert.equal(auditMeasuredTiming(missing).referenceSeconds,null);
assert.ok(auditMeasuredTiming(missing).issues.some(x=>x.code==='DURATION_INVALID'));

const legacy = structuredClone(rows);
legacy[2].timing_capture_version = null;
assert.equal(auditMeasuredTiming(legacy).canAnalyzeMeasuredTiming,false);

const hierarchy = structuredClone(rows);
hierarchy[1].hierarchy_2 = 1;
assert.ok(auditMeasuredTiming(hierarchy).issues.some(x=>x.code==='HIERARCHY_INVALID'));

const duplicates = structuredClone(rows);
duplicates[2].position = 1;
assert.ok(auditMeasuredTiming(duplicates).issues.some(x=>x.code==='FRACTAL_DUPLICATED'));

const notCaptured = structuredClone(rows);
notCaptured[0].response_timing_metadata.first.first_input_at = null;
assert.ok(auditMeasuredTiming(notCaptured).issues.some(x=>x.code==='INPUT_TIMESTAMPS_INVALID'));

const wrongPoint = structuredClone(rows);
wrongPoint[1].connection_point = 'v1_p3';
assert.ok(auditMeasuredTiming(wrongPoint).issues.some(x=>x.code==='MATRIX_IDS_INCONSISTENT'));

// Segunda amostra real de teste: só números e códigos, sem identificação.
const firstApplication = [
  { position:1, vortex:'v1', connection_point:'v1_p4', fractal_code:'v1_p4_f1',
    hierarchy_1:2, hierarchy_2:1, hierarchy_3:3,
    response_1_duration_ms:13662, response_2_duration_ms:20743, response_3_duration_ms:16576 },
  { position:2, vortex:'v2', connection_point:'v2_p1', fractal_code:'v2_p1_f4',
    hierarchy_1:2, hierarchy_2:1, hierarchy_3:3,
    response_1_duration_ms:37012, response_2_duration_ms:29220, response_3_duration_ms:49758 },
  { position:3, vortex:'v3', connection_point:'v3_p6', fractal_code:'v3_p6_f4',
    hierarchy_1:2, hierarchy_2:3, hierarchy_3:1,
    response_1_duration_ms:5460, response_2_duration_ms:27402, response_3_duration_ms:14284 },
].map(captured);
assert.equal(auditMeasuredTiming(firstApplication).canAnalyzeMeasuredTiming,true);
assert.equal(auditMeasuredTiming(firstApplication).referenceSeconds,20.743);
assert.equal(auditMeasuredTiming(rows.slice(0,1)).referenceSeconds,11.867);

const gap = structuredClone(rows.slice(0,2));
gap[1].position = 3;
assert.ok(auditMeasuredTiming(gap).issues.some(x=>x.code==='FRACTAL_POSITION'));

assert.equal(auditMeasuredTiming([]).canAnalyzeMeasuredTiming,false);
assert.ok(auditMeasuredTiming([...rows, rows[0]]).issues.some(x=>x.code==='FRACTAL_COUNT'));
console.log('ETAPA 2A AUDIT PASS | 3 fractais | 9 tempos | mediana 14.136 s | interrupcoes e ausencias bloqueadas');
