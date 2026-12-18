/**
 * Emite A3 real em DOCX com fixture sintética.
 * Independente de Supabase e OpenAI. Verifica modelo canônico e reutilização do V2.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {buildLifenergyA3CanonicalDocx,A3_CANONICAL_TEMPLATE_VERSION}=
 require('../.build/editorial-check/services/reports/lifenergyA3Canonical.js');
const data={
 profile:{id:'profile-offline'},
 organization:{id:'org-offline',name:'Empresa de Teste',
  logo_mime_type:'image/png',
  logo_content_base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kPrkAAAAASUVORK5CYII='},
 journey:{id:'j-offline',code:'LFE-EXEMPLO',applicator_name:'Aplicadora Exemplo',status:'completed'},
 response:{id:'r-offline',full_name:'Pessoa de Teste',application_date:'2026-12-09',
  applicator_name:'Aplicadora Exemplo'},
};
const rows=[1,2,3].map((i)=>({
 position:i,hierarchy_1:3,hierarchy_2:2,hierarchy_3:1
}));
const result={
 aggregates:{vortex:{consigo:{totalPct:.35},outro:{totalPct:.30},todo:{totalPct:.35}}},
 trail:[
  {pointName:'Parceiros',vortex:'outro'},
  {pointName:'Intelectual',vortex:'consigo'},
  {pointName:'Institucional',vortex:'todo'}
 ]
};
const str=(s)=>s.repeat(2);
const n={
 fractals:rows.map((r,i)=>({
  position:i+1,patterns:[
   str('A narrativa associa escolhas, recursos e vínculos, com evidências nas respostas. '),
   str('O desenvolvimento emerge da reflexão sobre experiências e resultados. '),
   str('Há oportunidade de reconhecer limites e ampliar a reciprocidade. ')
  ]
 })),
 groups:[
  {title:'Prosperidade a serviço da família',points:['Financeiro','Familiar','Pais'],
   force:'Planejamento como expressão de cuidado com a família.',
   attention:'Cuidar sem comprometer o próprio percurso.'},
  {title:'Realização pela experiência',points:['Profissional','Processos de vida'],
   force:'Curiosidade e capacidade de aprender pela experimentação.',
   attention:'Experimentar com direção e critérios de escolha.'},
  {title:'Corpo, afeto e conexões',points:['Físico','Sentimento','Social'],
   force:'Vínculos significativos e disponibilidade afetiva.',
   attention:'Repartir responsabilidades e proteger espaços próprios.'},
 ],
 centralMovement:str('Os padrões conectam recursos pessoais e vínculos, em diálogo com o momento avaliado. '),
 logicalSynthesis:str('As decisões e as emoções convergem para prioridades que dependem de equilíbrio entre autonomia e reciprocidade. '),
 developmentDirection:str('O desenvolvimento pede novas possibilidades de contribuição e escolha, sem perder os recursos já mobilizados. '),
 profile:str('O perfil demonstra compromisso com vínculos e recursos de planejamento, com abertura para experiências e aprendizagem. '),
 resources:str('Os recursos atuais sustentam compromissos e podem ampliar entregas a diferentes contextos. '),
 improvements:[
 'Dialogar sobre responsabilidades e reconhecer limites pessoais.',
 'Experimentar uma ideia de desenvolvimento e registrar resultados.',
 'Construir vínculos de colaboração e encontrar caminhos compartilhados.',
 'Conservar acordos de reciprocidade que respeitem os projetos próprios.',
 'Revisar escolhas a partir de erros e acertos documentados.',
 'Compartilhar aprendizados e rever a participação coletiva.'
 ]
};
const bytes=buildLifenergyA3CanonicalDocx(data,rows,result,n);
assert(bytes.length>2000,'A3 vazio');
assert.equal(bytes.subarray(0,4).toString('hex'),'504b0304','não é ZIP/DOCX');
assert.match(A3_CANONICAL_TEMPLATE_VERSION,/a3_retrato_v10/);
fs.writeFileSync('_a3_smoke_artifact.docx',bytes);
console.log('A3 canônico gerado:',bytes.length,'bytes');
