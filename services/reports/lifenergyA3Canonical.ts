/**
 * Modelo Canônico — Relatório Executivo Lifenergy A3.
 * Estrutura aprovada V10: quatro blocos, A3 retrato, infográficos, trilha e assinatura.
 * NÃO executa OpenAI nem recalcula: recebe exclusivamente o V2 persistido.
 * Elementos e textos em OOXML editável; nunca converte dados em imagem estática.
 */
import type { LifenergyV1ReportData } from './lifenergyV1Types';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import type { calculateLifenergyV2 } from '../mathV2/core';
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import { createZip,getOrganizationLogoMedia } from './lifenergyV1Docx';

export const A3_CANONICAL_TEMPLATE_VERSION='a3_retrato_v10_20261217';
type Calculation=ReturnType<typeof calculateLifenergyV2>;
const COLORS={teal:'0F6E6E',dark:'173A40',tiffany:'39BFC1',orange:'F0955A',
 lilac:'A78BD2',light:'EAF7F7',ink:'26353A',gray:'66777A',line:'D7E5E4'};
const clean=(v:unknown)=>String(v??'').replace(/\s+/g,' ').trim();
const trunc=(v:unknown,max:number)=>{const s=clean(v);return s.length>max?s.slice(0,max-1).trimEnd()+'…':s;};
const x=(v:unknown)=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')
 .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const pct=(v:number)=>Number.isFinite(v)?Math.round(v*100)+'%':'—';
const dt=(v:unknown)=>{const s=clean(v);const m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:s||'—';};
const run=(s:unknown,bold=false,color=COLORS.ink,size=18)=>
 '<w:r><w:rPr>'+(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+x(s)+'</w:t></w:r>';
function p(s:unknown,opt?:{bold?:boolean;color?:string;size?:number;before?:number;after?:number;justify?:boolean;center?:boolean;keep?:boolean}){
 const o=opt||{};
 return '<w:p><w:pPr><w:spacing w:before="'+(o.before??0)+'" w:after="'+(o.after??75)+'" w:line="245" w:lineRule="auto"/>'+
 (o.justify?'<w:jc w:val="both"/>':o.center?'<w:jc w:val="center"/>':'')+
 (o.keep?'<w:keepNext/>':'')+'</w:pPr>'+run(s,!!o.bold,o.color??COLORS.ink,o.size??18)+'</w:p>';
}
function cell(contents:string,w:number,shade?:string,align:'left'|'center'='left'){
 return '<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+
 (shade?'<w:shd w:fill="'+shade+'"/>':'')+
 '<w:vAlign w:val="center"/><w:tcMar><w:top w:w="95" w:type="dxa"/>'+
 '<w:bottom w:w="95" w:type="dxa"/><w:left w:w="130" w:type="dxa"/>'+
 '<w:right w:w="130" w:type="dxa"/></w:tcMar></w:tcPr>'+
 (align==='center'?contents.replace(/<w:pPr>/g,'<w:pPr><w:jc w:val="center"/>'):contents)+'</w:tc>';
}
function tbl(rows:Array<Array<{text:string;bg?:string;bold?:boolean;size?:number;color?:string}>>, widths:number[]){
 const tableRows=rows.map((row,i)=>'<w:tr><w:trPr><w:cantSplit/>'+
 (i===0?'<w:tblHeader/>':'')+'</w:trPr>'+
 row.map((c,j)=>cell(p(c.text,{bold:c.bold,color:c.color||COLORS.ink,size:c.size||17,after:0}),
 widths[j],c.bg)).join('')+'</w:tr>').join('');
 return '<w:tbl><w:tblPr><w:tblW w:w="'+widths.reduce((a,b)=>a+b,0)+'" w:type="dxa"/>'+
 '<w:tblLayout w:type="fixed"/><w:tblBorders>'+
 ['top','bottom','left','right','insideH','insideV'].map(e=>
 '<w:'+e+' w:val="single" w:sz="4" w:color="'+COLORS.line+'"/>').join('')+
 '</w:tblBorders></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+
 '</w:tblGrid>'+tableRows+'</w:tbl>';
}
function blockHeading(n:string,title:string,subtitle:string){
 return tbl([[{text:n,bg:COLORS.teal,color:'FFFFFF',bold:true,size:21},
 {text:title,bg:COLORS.light,color:COLORS.dark,bold:true,size:21},
 {text:subtitle,bg:COLORS.light,color:COLORS.gray,bold:true,size:14}]],[670,9950,4580]);
}
function sectionSpace(){return p('',{after:0,size:6,before:35});}
function logoXml():string{
 const cx=1980000,cy=520000;
 return '<w:p><w:pPr><w:jc w:val="left"/><w:spacing w:after="0"/></w:pPr><w:r>'+
 '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'+
 '<wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="3" name="Logomarca da empresa"/>'+
 '<wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
 '<pic:pic><pic:nvPicPr><pic:cNvPr id="3" name="Logomarca"/><pic:cNvPicPr/></pic:nvPicPr>'+
 '<pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
 '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm>'+
 '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'+
 '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}
export function buildLifenergyA3CanonicalDocx(data:LifenergyV1ReportData,
 rows:readonly AutomaticFractalRow[],result:Calculation,n:V2EditorialNarrative):Buffer{
 if(!rows.length||!result||!n||n.groups?.length!==3)throw new Error('A3 exige a narrativa completa do V2 arquivado.');
 const logo=getOrganizationLogoMedia(data);
 const w=15200;
 const blocks:string[]=[];
 const add=(...v:string[])=>blocks.push(...v);
 add(tbl([[{text:logo?'':'LIFENERGY DIGITAL',bold:true,color:COLORS.teal,size:21},
 {text:'Relatório Executivo Lifenergy A3',bold:true,color:COLORS.teal,size:29}]],[3300,11900]));
 // Identificação sem reproduzir informações pessoais desnecessárias.
 add(tbl([[{text:'PESSOA AVALIADA\n'+clean(data.response.full_name),bg:COLORS.light,bold:true},
 {text:'FORMULÁRIO\n'+clean(data.journey.code),bg:COLORS.light,bold:true},
 {text:'APLICAÇÃO\n'+dt(data.response.application_date),bg:COLORS.light,bold:true},
 {text:'FINALIDADE\nAutodesenvolvimento',bg:COLORS.light,bold:true}]],[3800,3800,3800,3800]));
 add(sectionSpace(),blockHeading('01','SUMÁRIO EXECUTIVO DO RELATÓRIO','DIAGNÓSTICO / DESAFIO'));
 // Ordem por hierarquia registrada, não por posição do fractal.
 const ranked=rows.flatMap((row,i)=>[1,2,3].map(k=>({
   hierarchy:Number(row['hierarchy_'+k as keyof AutomaticFractalRow]??0),
   fractal:i,
   paragraph:n.fractals[i]?.patterns[k-1]||''
 }))).sort((a,b)=>b.hierarchy-a.hierarchy);
 const first=ranked.filter(v=>v.paragraph).slice(0,3).map(v=>trunc(v.paragraph,185)).join(' ');
 const groupNames=n.groups.map(g=>g.title+' ('+g.points.join(', ')+')').join('; ');
 const second='Os grupos de padrões articulam '+trunc(groupNames,350)+
 '. '+trunc(n.centralMovement,230);
 const trail=result.trail.map(t=>t.pointName||'').filter(Boolean);
 const third=trunc(n.profile,200)+' '+trunc(n.resources,135)+
 ' Competência expressa o valor efetivamente entregue aos contextos de atuação. '+
 trunc(n.developmentDirection,185)+' A trilha propõe '+trail.join(' → ')+'.';
 add(p(first||trunc(n.logicalSynthesis,550),{justify:true,before:85,after:95}),
     p(second,{justify:true,after:95}),
     p(third,{justify:true,after:90}));
 add(p('COMPOSIÇÃO DA ENERGIA POR VÓRTICE',{bold:true,color:COLORS.teal,size:17,before:45,after:30}));
 add(tbl([
 [{text:'RELAÇÃO CONSIGO',bg:COLORS.tiffany,color:COLORS.dark,bold:true},
  {text:'RELAÇÃO COM O OUTRO',bg:COLORS.orange,color:COLORS.dark,bold:true},
  {text:'RELAÇÃO COM O TODO',bg:COLORS.lilac,color:COLORS.dark,bold:true}],
 [{text:pct(result.aggregates.vortex.consigo.totalPct),bg:'F1FBFA',size:31,bold:true,color:COLORS.dark},
  {text:pct(result.aggregates.vortex.outro.totalPct),bg:'FFF4EA',size:31,bold:true,color:COLORS.dark},
  {text:pct(result.aggregates.vortex.todo.totalPct),bg:'F8F2FD',size:31,bold:true,color:COLORS.dark}]
 ],[5100,5100,5000]));
 add(p('Os campos representam a organização atual da energia no modelo. Os valores não antecipam resultados futuros.',
 {size:15,color:COLORS.gray,before:30,after:65}));
 add(blockHeading('02','COMO OS PADRÕES SE ARTICULAM','INTERPRETAÇÃO / HIPÓTESES'));
 add(tbl([
 n.groups.map((g,i)=>({text:g.title.toUpperCase()+'\n'+g.points.join(' · '),bg:[COLORS.light,'FFF4EA','F8F2FD'][i],
   bold:true,color:COLORS.dark,size:17})),
 n.groups.map(g=>({text:'RECURSOS\n'+trunc(g.force,140),size:16})),
 n.groups.map(g=>({text:'OPORTUNIDADES\n'+trunc(g.attention,155),size:16}))
 ],[5100,5100,5000]));
 add(p('Hipótese integradora. '+trunc(n.logicalSynthesis,360)+
 ' Esta leitura orienta reflexão, não constitui diagnóstico clínico.',{
 justify:true,before:85,after:115}));
 add(blockHeading('03','MOVIMENTOS DE DESENVOLVIMENTO','CICLO 4D · EVOLUÇÃO PESSOAL'));
 const d4=[
 {n:'D1 · DIAGNOSTICAR',description:'Reconhecer o momento avaliado e os recursos em evidência.',c:COLORS.tiffany},
 {n:'D2 · DECODIFICAR',description:'Compreender como os padrões se conectam e se repetem.',c:COLORS.lilac},
 {n:'D3 · DESENVOLVER',description:'Experimentar práticas coerentes com as oportunidades.',c:COLORS.orange},
 {n:'D4 · DURABILIZAR',description:'Consolidar aprendizados e revisar novas evidências.',c:'C4EEEB'}
 ];
 add(tbl([d4.map(v=>({text:v.n,bold:true,bg:v.c,size:16,color:COLORS.dark})),
 d4.map(v=>({text:v.description,bg:'F8FBFB',size:16}))],[3800,3800,3800,3800]));
 add(p('O Ciclo 4D articula leitura, prática e continuidade. Novas evidências orientam a revisão sem prometer resultados.',
 {color:COLORS.gray,size:15,before:100,after:135}));
 add(tbl([
 [{text:'PONTOS DE CONEXÃO',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15},
 {text:'DESENVOLVER · PRÁTICAS INICIAIS',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15},
 {text:'DURABILIZAR · CONTINUIDADE',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15}],
 ...n.groups.map((g,i)=>[
 {text:g.points.slice(0,3).join(' · '),size:16},
 {text:trunc(n.improvements[i]||g.attention,175),size:16},
 {text:trunc(n.improvements[i+3]||g.force,175),size:16}
 ])
 ],[3400,5900,5900]));
 add(p('Horizonte possível: ampliar autonomia, experimentação consistente e reciprocidade em vínculos e escolhas.',
 {color:COLORS.gray,size:16,before:95,after:110}));
 add(blockHeading('04','TRILHA DE DESENVOLVIMENTO','PLANO DE AÇÃO PESSOAL'));
 add(p('A trilha converte as oportunidades anteriores em práticas observáveis. Cada novo ponto é proposto como caminho complementar aos recursos já demonstrados, e não como deficiência ou correção da pessoa avaliada.',
 {justify:true,before:90,after:125}));
 const opp=[n.groups[2]?.attention,n.groups[1]?.attention,n.groups[0]?.attention];
 add(tbl([
 [{text:'PONTO DE CONEXÃO',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15},
  {text:'PRÁTICA PESSOAL · D3',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15},
  {text:'CONTINUIDADE · D4',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15},
  {text:'EVIDÊNCIA DE EVOLUÇÃO',bg:COLORS.teal,color:'FFFFFF',bold:true,size:15}],
 ...result.trail.slice(0,3).map((t,i)=>[
  {text:clean(t.pointName)||'A desenvolver',bold:true,size:16},
  {text:trunc(n.improvements[i]||opp[i]||'Experimentar uma prática alinhada à oportunidade.',135),size:16},
  {text:trunc(n.improvements[i+3]||'Revisar a prática com novos registros.',135),size:16},
  {text:trunc(opp[i]||'Registro de aprendizagem e revisão das escolhas.',135),size:16}
 ])
 ],[2450,4550,4350,3850]));
 add(p('QUESTÃO PARA REVISITAR NO PRÓXIMO CICLO 4D: O que se transformou nas escolhas, nos vínculos e na forma de contribuir?',{
  bold:true,size:16,before:105,after:150,color:COLORS.dark}));
 add(p('Fonte: Relatório Lifenergy V2 homologado, formulário '+data.journey.code+
 '. A interpretação orienta o desenvolvimento pessoal; não constitui diagnóstico clínico nem previsão de resultados.',{
 size:14,color:COLORS.gray,after:165,justify:true}));
 const applicator=clean(data.response.applicator_name)||clean(data.journey.applicator_name)||'Não informado';
 add(tbl([[{text:'ASSINATURA DO(A) APLICADOR(A)\n________________________________________\n'+applicator,
 bg:COLORS.light,size:17},{text:'DATA DA ASSINATURA\n____ / ____ / ______\nData da aplicação: '+
 dt(data.response.application_date),bg:COLORS.light,size:17}]],[9200,6000]));
 add(p('Lifenergy Digital',{color:COLORS.gray,size:14,center:true,before:70,after:0}));
 const body=blocks.join('');
 const documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
 '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '+
 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '+
 'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '+
 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '+
 'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+
 body+'<w:sectPr><w:pgSz w:w="16838" w:h="23811"/>'+
 '<w:pgMar w:top="490" w:right="820" w:bottom="490" w:left="820" w:header="250" w:footer="250"/>'+
 '</w:sectPr></w:body></w:document>';
 const ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
 '<Default Extension="xml" ContentType="application/xml"/>'+
 '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
 '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>'+
 '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'+
 '</Types>';
 const rootRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
 '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'+
 '</Relationships>';
 const documentRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
 (logo?'<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/company_logo.'+logo.extension+'"/>':'')+
 '</Relationships>';
 // Preserva logomarca da empresa no documento, sem alterar a fonte de verdade do V2.
 const entries:Array<{name:string;data:string|Buffer}>=[
  {name:'[Content_Types].xml',data:ct},{name:'_rels/.rels',data:rootRels},
  {name:'word/_rels/document.xml.rels',data:documentRels},
  {name:'word/document.xml',data:documentXml.replace(
    logo?'<w:tc><w:tcPr><w:tcW w:w="3300"':'<no-logo-placeholder>',
    logo?'<w:tc><w:tcPr><w:tcW w:w="3300"':'<no-logo-placeholder>'
  )}
 ];
 if(logo){
   // Substitui apenas o conteúdo da primeira célula do cabeçalho pela imagem,
   // sem modificar o restante das quatro seções.
   const index=entries.findIndex(v=>v.name==='word/document.xml');
   let xml=entries[index].data as string;
   const firstP='<w:p><w:pPr><w:spacing w:before="0" w:after="75" w:line="245" w:lineRule="auto"/></w:pPr>'+run('',false,COLORS.ink,18)+'</w:p>';
   xml=xml.replace(firstP,logoXml());
   entries[index]={name:'word/document.xml',data:xml};
   entries.push({name:'word/media/company_logo.'+logo.extension,data:logo.buffer});
 }
 return createZip(entries);
}
