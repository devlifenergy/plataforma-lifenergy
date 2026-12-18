/**
 * Relatório Executivo Lifenergy A3 — fonte editorial HOMOLOGADA V10.
 * Não reconstrói a diagramação por tabelas genéricas: reutiliza o OOXML original
 * aprovado, com as três artes da prova homologada e textos editáveis no Word.
 * Identificação, conteúdo, números e artes variáveis vêm exclusivamente do V2
 * canônico já arquivado; nenhuma chamada adicional à IA.
 */
import { gunzipSync } from 'node:zlib';
import { ImageResponse } from 'next/og';
import { createElement as h } from 'react';
import type { LifenergyV1ReportData } from './lifenergyV1Types';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import type { calculateLifenergyV2 } from '../mathV2/core';
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import { CONNECTION_POINTS } from '../mathV2/matrix';
import { createZip,getOrganizationLogoMedia } from './lifenergyV1Docx';
import { A3_V10_TEMPLATE_GZIP_BASE64 } from './assets/a3V10Template';
import { generateA3V10Infographics } from './a3V10Infographics';

export const A3_CANONICAL_TEMPLATE_VERSION = 'a3_v10_aprovado_fidelidade_20261218';
type Calc=ReturnType<typeof calculateLifenergyV2>;
const clean=(v:unknown)=>String(v??'').replace(/\s+/g,' ').trim();
const xml=(v:unknown)=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')
 .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 .replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const shorten=(v:unknown,max:number):string=>{
 const s=clean(v);if(s.length<=max)return s;
 const fragment=s.slice(0,max-1);const cut=fragment.lastIndexOf(' ');
 return fragment.slice(0,cut>Math.floor(max*.6)?cut:max-1).trimEnd()+'…';
};
const pct=(v:number)=>Number.isFinite(v)?Math.round(v*100)+'%':'—';
const brDate=(v:string|null|undefined)=>{
 const m=clean(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
 return m?`${m[3]}/${m[2]}/${m[1]}`:'—';
};
const fancyDate=(v:string|null|undefined)=>{
 const m=clean(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
 const months=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 return m?Number(m[3]).toString().padStart(2,'0')+' '+months[Number(m[2])-1]+' '+m[1]:'—';
};
const vortex=(v:unknown)=>v==='consigo'?'Relação consigo':v==='outro'?'Relação com o outro':'Relação com o todo';
const pointLabel=(id:string|null|undefined)=>CONNECTION_POINTS.find(p=>p.id===id)?.name||id||'Fractal';
const numbered=(r:Calc)=>[
 ['consigo',r.aggregates.vortex.consigo],
 ['outro',r.aggregates.vortex.outro],
 ['todo',r.aggregates.vortex.todo]
] as const;

function substitutionMap(data:LifenergyV1ReportData,rows:readonly AutomaticFractalRow[],r:Calc,
 n:V2EditorialNarrative):Record<string,string>{
 const top=[...r.points].sort((a,b)=>b.measuredPct-a.measuredPct)[0];
 const most=top?.name||'um ponto de conexão';
 const labels=rows.map((row,i)=>pointLabel(row.connection_point)||'Fractal '+(i+1));
 const answerSummary=rows.map((row,i)=>{
  const title=labels[i];const fr=n.fractals[i];
  const quotes=[row.response_1,row.response_2,row.response_3]
    .map(s=>clean(s)).filter(Boolean).map(x=>'“'+shorten(x,48)+'”').join(', ');
  return `No fractal ${title}, as respostas ${quotes} sugerem ${shorten(fr?.interpretation||'',145)}.`;
 }).join(' ');
 const p01=shorten('O relatório deve ser lido como um retrato do momento, e não como um diagnóstico definitivo. '+
  answerSummary+' As leituras são hipóteses orientadas pelas respostas, sem pressupor causalidade psicológica.',795);
 const namedGroups=n.groups.map(g=>{
  const pts=g.points.map(clean).filter(Boolean).slice(0,3).join(', ');
  return `O grupo de padrões “${shorten(g.title,48)}” reúne ${shorten(pts,88)}`;
 });
 const p02=shorten(`Na leitura do modelo matemático, ${most} concentra a maior energia revelada. `+
   namedGroups.join('; ')+'. '+shorten(n.centralMovement,238)+
  ' A articulação entre os vórtices indica oportunidades de reflexão sobre escolhas, relações e autocuidado.',710);
 const trailNames=r.trail.slice(0,3).map(x=>x.pointName||'').filter(Boolean);
 const p03=shorten('A direção de desenvolvimento parte dos recursos identificados e busca ampliar a capacidade de realizar escolhas compartilhadas e sustentáveis. '+
  'Na concepção de Joel Dutra, competência se evidencia pela entrega: o valor que a pessoa agrega aos contextos em que atua, não apenas pela capacidade que possui. '+
  shorten(n.developmentDirection,305)+' A trilha '+trailNames.join(' → ')+
  ' propõe transformar os aprendizados em práticas, fortalecer a reciprocidade e rever compromissos a partir de evidências.',835);
 const fields=numbered(r);
 const p05=shorten(`Leitura dos campos: consigo ${pct(fields[0][1].totalPct)}, outro ${pct(fields[1][1].totalPct)} e todo ${pct(fields[2][1].totalPct)} da energia total. `+
  `Os percentuais revelados (${fields.map(x=>pct(x[1].measuredPct)).join(', ')}) integram esses totais; a diferença decorre da projeção matemática por ressonância.`,220);
 const p09=shorten('Hipótese integradora: '+n.centralMovement+' O ponto de atenção é verificar como as prioridades de desenvolvimento podem ser compartilhadas sem comprometer a autonomia. A interpretação deve ser confirmada ou ajustada pela própria pessoa.',285);
 const opp=[n.groups[2]?.attention,n.groups[1]?.attention,n.groups[0]?.attention];
 const relations=r.trail.slice(0,3).map((t,i)=>{
  const g=[3,2,1][i];
  return `${t.pointName||'O ponto de conexão'} conecta-se à oportunidade “${shorten(opp[i]||'Ampliação de possibilidades',105)}” (grupo de padrões ${g})`;
 }).join('; ');
 const p15=shorten('A Trilha de Desenvolvimento traduz diretamente as três oportunidades apresentadas no item 2. '+relations+'. '+
  'Cada ação orienta escolhas, práticas de desenvolvimento e evidências de evolução. Os pontos são apresentados como possibilidades complementares aos recursos atuais, não como déficits comprovados.',805);
 const result:Record<string,string>={
  A3_P01:p01,A3_P02:p02,A3_P03:p03,A3_P05:p05,A3_P09:p09,
  A3_P12:'O 4D reúne Diagnosticar e Decodificar (leitura), Desenvolver (práticas) e Durabilizar (continuidade). Novas evidências alimentam a revisão, sem previsão de resultados.',
  A3_P13:shorten('Horizonte possível: '+n.growthPoint,115),
  A3_P15:p15,
  A3_P18:'Fonte: Relatório Lifenergy, formulário '+clean(data.journey.code)+'. As interpretações orientam reflexão e desenvolvimento pessoal; não constituem diagnóstico clínico, causalidade comprovada ou previsão de resultados.',
  A3_PERSON:shorten(clean(data.response.full_name)||'Não informado',90),
  A3_FORM:clean(data.journey.code)||'—',
  A3_APPLICATION:fancyDate(data.response.application_date),
  A3_PURPOSE:shorten(clean(data.response.participation_objective)||'Autodesenvolvimento',95),
  A3_APPLICATOR:clean(data.response.applicator_name)||clean(data.journey.applicator_name)||'Não informado',
  A3_APPL_DATE:'Aplicação: '+brDate(data.response.application_date),
  A3_QUESTION:'Quais práticas passei a sustentar e de que forma elas ampliaram minhas escolhas e relações?'
 };
 for(let i=0;i<3;i++){
  const g=n.groups[i];
  result[`A3_G${i+1}_TITLE`]='G'+(i+1)+'  '+shorten(g.title,38).toLocaleUpperCase('pt-BR');
  result[`A3_G${i+1}_POINTS`]=shorten(g.points.join(' · '),105);
  const row=i+1;
  result[`A3_ACT${row}_0`]=shorten(g.points.slice(0,2).join(' · '),55);
  result[`A3_ACT${row}_1`]=shorten(n.improvements[i]||g.attention,150);
  result[`A3_ACT${row}_2`]=shorten(n.improvements[i+3]||g.force,155);
 }
 for(let i=0;i<3;i++){
  const row=i+1,t=r.trail[i];
  const point=t?.pointName||'A desenvolver';
  result[`A3_TRAIL${row}_NAME`]=shorten(point.toUpperCase(),32);
  result[`A3_TRAIL${row}_VORTEX`]=vortex(t?.vortex)+' · G'+(4-row);
  result[`A3_TRAIL${row}_1`]=shorten(n.improvements[i]||opp[i]||'',155);
  result[`A3_TRAIL${row}_2`]=shorten(n.improvements[i+3]||n.developmentDirection,135);
  result[`A3_TRAIL${row}_3`]=shorten('Evidência de evolução: '+(opp[i]||'registro da prática e revisão das escolhas.'),135);
 }
 return result;
}

async function drawLogo(data:LifenergyV1ReportData):Promise<Buffer>{
 const logo=getOrganizationLogoMedia(data);
 const src=logo?'data:image/'+(logo.extension==='jpg'?'jpeg':'png')+';base64,'+
  logo.buffer.toString('base64'):null;
 const root=h('div',{style:{position:'relative',display:'flex',width:2320,height:600,
  backgroundColor:'#FFFFFF',justifyContent:'flex-start',alignItems:'center'}},
  src?h('img',{src,alt:'Logomarca da empresa',style:{width:2320,height:600,objectFit:'contain',objectPosition:'left center'}}):
   h('div',{style:{display:'flex',fontSize:105,fontFamily:'Arial, sans-serif',fontWeight:700,color:'#0F6E6E'}},
    clean(data.organization.name)||'Lifenergy Digital'));
 const png=Buffer.from(await new ImageResponse(root,{width:2320,height:600}).arrayBuffer());
 if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw new Error('Logo A3 inválida.');
 return png;
}

/**
 * O A3 é montado de um modelo visual original versionado, em vez de uma
 * reinterpretação de seu design. O arquivo final deve permanecer no banco como
 * byte stream imutável; esta função NUNCA gera ou reabre análise OpenAI.
 */
export async function buildLifenergyA3CanonicalDocx(data:LifenergyV1ReportData,
 rows:readonly AutomaticFractalRow[],r:Calc,n:V2EditorialNarrative):Promise<Buffer>{
 if(!rows?.length||!r||n?.groups?.length!==3||n?.fractals?.length!==rows.length)
  throw new Error('O relatório base está incompleto para composição do A3.');
 const zipped=Buffer.from(A3_V10_TEMPLATE_GZIP_BASE64,'base64');
 const entries=JSON.parse(gunzipSync(zipped).toString('utf8')) as Record<string,string>;
 let word=entries['word/document.xml'];
 if(!word||!entries['word/styles.xml'])throw new Error('Modelo V10 aprovado não disponível.');
 const values=substitutionMap(data,rows,r,n);
 for(const [key,value] of Object.entries(values)){
  const token='[[A3_'+key.replace(/^A3_/,'')+']]';
  if(!word.includes(token))throw new Error('Campo canônico A3 ausente: '+key);
  word=word.replaceAll(token,xml(value));
 }
 if(/\[\[A3_[A-Z0-9_]+\]\]/.test(word))throw new Error('A3 contém campos sem preenchimento.');
 entries['word/document.xml']=word;
 const [graphics,logo]=await Promise.all([generateA3V10Infographics(r,n),drawLogo(data)]);
 const content:Array<{name:string;data:string|Buffer}>=Object.entries(entries).map(([name,text])=>({name,data:text}));
 for(const g of graphics)content.push({name:'word/media/'+g.name,data:g.bytes});
 content.push({name:'word/media/image4.png',data:logo});
 const docx=createZip(content);
 if(docx.subarray(0,4).toString('hex')!=='504b0304'||docx.length<30000)
  throw new Error('Documento A3 V10 não montado corretamente.');
 return docx;
}