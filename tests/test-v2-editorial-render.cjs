/*
 * Smoke test 100% offline: A23 anonimizado, sem OpenAI, sem Supabase.
 * Valida gráficos PNG e pacote DOCX do gerador editorial, não o conteúdo interpretativo.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {calculateLifenergyV2}=require('../.build/editorial-check/services/mathV2/core.js');
const {renderLifenergyV2Charts}=require('../.build/editorial-check/services/reports/lifenergyV2Charts.js');
const {buildLifenergyV2EditorialDocx}=require('../.build/editorial-check/services/reports/lifenergyV2Editorial.js');
const {V2_ENTRY_DEVELOPMENT_GOALS}=require('../.build/editorial-check/services/reports/lifenergyV2Competencies.js');
const example=[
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
const result=calculateLifenergyV2({fractals:example,timingSource:'measured',sourceId:'A23_CONTRACT_SMOKE'});
assert.equal(V2_ENTRY_DEVELOPMENT_GOALS.v1_p6,'Aprender com rapidez e usar o raciocínio para resolver problemas novos.');
assert.equal(V2_ENTRY_DEVELOPMENT_GOALS.v2_p6,'Trabalhar em rede e valorizar quem constrói junto.');
assert.equal(V2_ENTRY_DEVELOPMENT_GOALS.v3_p3,'Compreender a lógica das instituições e contribuir para que melhorem.');
const answers=[
  ['Investir recursos','Experimentar negócios','Cuidar da família'],
  ['Acolhimento','Cuidado','Dedicação'],
  ['Planejar viagens','Praticar esporte','Criar novas conexões']
];
const just=[
  ['Segurança para o futuro','Aprendizado pela prática','Apoio familiar coletivo'],
  ['Expressar afeto','Ser presente na rotina','Garantir recursos para pais'],
  ['Conhecer destinos','Exercitar o corpo','Formar relações sociais']
];
const rows=example.map((f,i)=>({
 position:i+1,vortex:i===0?'consigo':i===1?'outro':'todo',connection_point:f.appliedPoint,
 fractal_code:f.code,presented_activity:'Fractal de demonstração '+(i+1),
 response_1:answers[i][0],response_2:answers[i][1],response_3:answers[i][2],
 justification_1:just[i][0],justification_2:just[i][1],justification_3:just[i][2],
 hierarchy_1:f.responses[0].hierarchy,hierarchy_2:f.responses[1].hierarchy,
 hierarchy_3:f.responses[2].hierarchy,
 response_1_duration_ms:Math.round(f.responses[0].durationSeconds*1000),
 response_2_duration_ms:Math.round(f.responses[1].durationSeconds*1000),
 response_3_duration_ms:Math.round(f.responses[2].durationSeconds*1000)
}));
const decisions=example.flatMap((f,i)=>f.responses.map((r,j)=>({
 fractalPosition:i+1,responseOrder:j+1,principal:r.principal,secondary:r.secondary||null,
 confidence:'alta',outcome:'coded',evidence:answers[i][j],
 rationale:'Codificação de referência reproduzida nesta execução offline.'
})));
const gate={acceptedForExperiment:true,decisions,issues:[],received:9,expected:9};
const filler='A narrativa desta seção é apenas um texto sintético de validação estrutural, não uma interpretação profissional. Este teste verifica a correta montagem dos gráficos e do documento DOCX.';
const narrative={
 fractals:rows.map(r=>({position:r.position,patterns:[filler,filler,filler],interpretation:filler,
   development:filler})),
 groups:[0,1,2].map(i=>({title:'Grupo '+(i+1),points:['Financeiro','Pais','Familiar'],
   shortText:'Padrão de demonstração estrutural.',force:'Organização',attention:'Contexto',
   analysis:filler})),
 logicalSynthesis:filler,waveReading:filler,connections:filler,generations:filler,
 developmentDirection:filler,centralMovement:filler,impulseReflection:filler,
 fieldsVertices:filler,patternsSummary:filler,growthPoint:filler,profile:filler,
 resources:filler,finalParagraph:filler,
 strengths:[filler,filler,filler,filler],
 attentionPoints:[filler,filler,filler,filler],
 improvements:[filler,filler,filler,filler,filler,filler]
};
const data={
 organization:{name:'Organização de demonstração',logo_content_base64:null,logo_mime_type:null},
 journey:{code:'LFE-DEMO-A23',applicator_name:'Demonstração'},
 response:{full_name:'Pessoa de demonstração',cpf:'—',email:'—',birth_date:'2000-01-01',
   naturalidade:'—',participation_objective:'Validação estrutural',
   application_date:'2026-12-09',application_type:'aplicacao_assistida',
   activity_choice:'aplicador',applicator_name:'Demonstração'}
};
(async()=>{
  const charts=await renderLifenergyV2Charts(rows,result,narrative);
  assert.equal(charts.length,6);
  for(const c of charts){
    assert.ok(c.png.length>1200,c.id+' PNG vazio');
    assert.equal(c.png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',c.id+' não é PNG');
  }
  const docx=buildLifenergyV2EditorialDocx(data,rows,result,gate,narrative,charts,'offline-fixture','automatic');
  assert.equal(docx.subarray(0,4).toString('hex'),'504b0304','arquivo não é um DOCX/ZIP');
  for(const c of charts)assert.ok(docx.includes(Buffer.from('word/media/'+c.id+'.png')),c.id+' ausente');
  const dest=process.env.GITHUB_WORKSPACE?
    require('node:path').join(process.env.GITHUB_WORKSPACE,'_v2_smoke_artifact.docx'):
    '/tmp/lifenergy_v2_smoke_artifact.docx';
  fs.writeFileSync(dest,docx);
  console.log('V2 SMOKE OK | seis PNGs reais, DOCX válido, imagens incorporadas, '+docx.length+' bytes.');
})().catch(error=>{console.error('V2 SMOKE FAIL:',error);process.exitCode=1;});
