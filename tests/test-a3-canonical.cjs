/* Teste ponta a ponta offline: aplica o modelo editorial A3 V10 original, sem IA. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {buildLifenergyA3CanonicalDocx,A3_CANONICAL_TEMPLATE_VERSION}=
 require('../.build/editorial-check/services/reports/lifenergyA3Canonical.js');
const data={
 profile:{id:'test-profile'},
 organization:{id:'test-org',name:'Empresa de Teste',logo_mime_type:'image/png',
  logo_content_base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kPrkAAAAASUVORK5CYII='},
 journey:{id:'test-journey',code:'LFE-DEMO-V10',applicator_name:'Aplicadora Exemplo',status:'completed'},
 response:{id:'test-response',full_name:'Pessoa de Teste',application_date:'2026-12-09',
  participation_objective:'Autodesenvolvimento',applicator_name:'Aplicadora Exemplo'}
};
const rows=[
 {position:1,connection_point:'v1_p4',response_1:'Investimentos',response_2:'Novos negócios',response_3:'Apoio à família'},
 {position:2,connection_point:'v2_p1',response_1:'Presença',response_2:'Cuidado',response_3:'Afeto'},
 {position:3,connection_point:'v3_p5',response_1:'Experiências',response_2:'Treinos',response_3:'Novos vínculos'}
];
const r={
 aggregates:{vortex:{consigo:{totalPct:.35,measuredPct:.15},outro:{totalPct:.30,measuredPct:.04},todo:{totalPct:.35,measuredPct:.16}}},
 clarityMean:.70,measuredFraction:.35,transformationMean:.56,
 points:[{name:'Financeiro',measuredPct:.18}],
 trail:[{pointName:'Parceiros',vortex:'outro'},{pointName:'Intelectual',vortex:'consigo'},{pointName:'Institucional',vortex:'todo'}]
};
const p='As respostas indicam planejamento, cuidado recíproco e disposição para aprender por experiências, sem permitir inferências causais comprovadas.';
const groups=[
 {title:'Prosperidade a serviço da família',points:['Financeiro','Familiar','Pais'],
  shortText:'Investimentos, apoio familiar e decisões sobre recursos.',force:'Planejamento como expressão de cuidado e segurança.',attention:'Cuidar sem comprometer o próprio percurso.'},
 {title:'Realização pela experiência',points:['Profissional','Processos de vida'],
  shortText:'Novos negócios, experiências e disposição para testar ideias.',force:'Abertura para aprender fazendo e refletindo sobre resultados.',attention:'Experimentar com direção e critérios de escolha.'},
 {title:'Corpo, afeto e conexões',points:['Físico','Sentimento','Social'],
  shortText:'Cuidado familiar, treinos e conexões pessoais autênticas.',force:'Dedicação aos vínculos e atenção às necessidades de bem-estar.',attention:'Repartir responsabilidades e proteger espaços próprios.'}
];
const n={
 fractals:rows.map((r,i)=>({position:i+1,interpretation:p,patterns:[p,p,p],development:p})),
 groups,
 logicalSynthesis:p,centralMovement:p,developmentDirection:p,
 patternsSummary:p,fieldsVertices:p,growthPoint:'autonomia no cuidado, experimentação consistente e reciprocidade nos vínculos.',
 profile:p,resources:p,finalParagraph:p,
 improvements:[
  'Dialogar sobre responsabilidades e definir acordos com outros participantes.',
  'Testar uma ideia com critérios simples e registrar as aprendizagens.',
  'Integrar períodos de autocuidado e cultivar conexões de apoio.',
  'Revisar acordos de reciprocidade e respeitar projetos individuais.',
  'Documentar erros e acertos, compartilhando conhecimento relevante.',
  'Participar de iniciativas coletivas, respeitando limites e prioridades.'
 ]
};
(async()=>{
 const bytes=await buildLifenergyA3CanonicalDocx(data,rows,r,n);
 assert(bytes.length>100000,'Documento muito pequeno');
 assert.equal(bytes.subarray(0,4).toString('hex'),'504b0304');
 assert.match(A3_CANONICAL_TEMPLATE_VERSION,/a3_v10_aprovado/);
 fs.writeFileSync('_a3_smoke_artifact.docx',bytes);
 console.log('A3 V10 template + infográficos homologados: '+bytes.length+' bytes');
})().catch(e=>{console.error('A3 V10 FAILURE',e);process.exitCode=1;});