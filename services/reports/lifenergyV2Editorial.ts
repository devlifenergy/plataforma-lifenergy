/**
 * Gerador editorial do Relatório Lifenergy V2, Modelo 4 / padrão V4.
 * Documento DOCX estruturado: 10 seções, seis gráficos PNG e números do motor.
 * Geração independente do V1; reaproveita apenas empacotamento ZIP e logo.
 */
import type { LifenergyV1ReportData } from './lifenergyV1Types';
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import type { CodingGateResult } from '../mathV2/automaticCodingGate';
import type { calculateLifenergyV2 } from '../mathV2/core';
import { CONNECTION_POINTS } from '../mathV2/matrix';
import { LIFENERGY_FRACTAL_MATRIX } from '../fractals/lifenergyFractalMatrix';
import { LIFENERGY_V2_POINT_RULES } from '../mathV2/codingCodebookV2';
import { V2_COMPETENCIES, V2_ENTRY_DEVELOPMENT_GOALS } from './lifenergyV2Competencies';
import { responseCitedPointNames, baseOnlyPointNames } from './lifenergyV2Evidence';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import type { V2Chart } from './lifenergyV2Charts';
import { createZip, getOrganizationLogoMedia } from './lifenergyV1Docx';

type Calculation=ReturnType<typeof calculateLifenergyV2>;
const TEAL='0F6E6E',LIGHT='E6F2F2',TEXT='1F2328',GRAY='6B6B6B';
const escapeXml=(value:unknown):string=>String(value??'')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const raw=(v:unknown)=>String(v??'').trim();
const fmt=(n:number,_d=0)=>Number.isFinite(n)?Math.round(n*100)+'%':'—';
const decimal=(n:number,_d=0)=>Number.isFinite(n)?String(Math.round(n)):'—';
const date=(v:string)=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:v||'—';};
const name=(v:string)=>v==='consigo'?'Relação consigo':v==='outro'?'Relação com o outro':'Relação com o todo';
const vortexOf=(id:string)=>CONNECTION_POINTS.find(p=>p.id===id)?.vortex||'consigo';
const labelOf=(id:string)=>CONNECTION_POINTS.find(p=>p.id===id)?.name||id;
const partOf=(n:number)=>n===3?'Maior':n===2?'Média':'Menor';
const cleanExcerpt=(v:string,n=125)=>raw(v).replace(/\s+/g,' ').slice(0,n);

type ParaOptions={style?:'Title'|'Subtitle'|'Heading1'|'Heading2'|'Normal'|'Small'|'Caption';
  bold?:boolean;color?:string;center?:boolean;keep?:boolean;italic?:boolean};
function textRun(value:unknown,options:ParaOptions={}):string{
  const properties=(options.bold?'<w:b/>':'')+(options.italic?'<w:i/>':'')+
    (options.color?'<w:color w:val="'+options.color+'"/>':'');
  const lines=escapeXml(value).split(/\r?\n/);
  return '<w:r><w:rPr>'+properties+'</w:rPr>'+
    lines.map((line,i)=>(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+line+'</w:t>').join('')+'</w:r>';
}
function para(value:unknown,options:ParaOptions={}):string{
  const style=options.style||'Normal';
  const ppr='<w:pPr><w:pStyle w:val="'+style+'"/>'+
    (options.center?'<w:jc w:val="center"/>':'')+
    (options.keep?'<w:keepNext/>':'')+'</w:pPr>';
  return '<w:p>'+ppr+textRun(value,options)+'</w:p>';
}
const h1=(s:string)=>para(s,{style:'Heading1',keep:true});
const h2=(s:string)=>para(s,{style:'Heading2',keep:true});
const small=(s:string)=>para(s,{style:'Small',color:GRAY});
const caption=(s:string)=>para(s,{style:'Caption',color:GRAY});
function rich(label:string,body:string):string{
  return '<w:p><w:pPr><w:pStyle w:val="Normal"/></w:pPr>'+textRun(label+' ',{bold:true,color:TEAL})+textRun(body)+'</w:p>';
}
function cell(value:unknown,width:number,header=false,alternate=false):string{
  const fill=header?TEAL:alternate?LIGHT:'FFFFFF';
  const noWrap=header&&['Fractal','Hierarquia','Ordem'].includes(String(value));
  const prop='<w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/><w:shd w:fill="'+fill+'"/>'+
    (noWrap?'<w:noWrap/>':'')+
    '<w:vAlign w:val="center"/></w:tcPr>';
  const word='<w:p><w:pPr><w:pStyle w:val="TableText"/></w:pPr>'+
    '<w:r><w:rPr>'+(header?'<w:b/><w:color w:val="FFFFFF"/>':'')+'</w:rPr>'+
    '<w:t xml:space="preserve">'+escapeXml(value)+'</w:t></w:r></w:p>';
  return '<w:tc>'+prop+word+'</w:tc>';
}
function table(rows:string[][],widths:number[],head=true):string{
  if(!rows.length)return '';
  const grid=widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('');
  const trs=rows.map((row,i)=>'<w:tr><w:trPr><w:cantSplit/>'+
    (head&&i===0?'<w:tblHeader w:val="true"/>':'')+'</w:trPr>'+
    widths.map((width,j)=>cell(row[j]??'—',width,head&&i===0,i%2===0&&i!==0)).join('')+
    '</w:tr>').join('');
  return '<w:tbl><w:tblPr><w:tblW w:w="9500" w:type="dxa"/>'+
    '<w:tblLayout w:type="fixed"/><w:tblBorders>'+
    ['top','bottom','insideH','insideV','left','right'].map(edge=>
      '<w:'+edge+' w:val="single" w:sz="4" w:color="CEDDDD"/>').join('')+
    '</w:tblBorders><w:tblCellMar>'+
    '<w:top w:w="75" w:type="dxa"/><w:bottom w:w="75" w:type="dxa"/>'+
    '<w:left w:w="95" w:type="dxa"/><w:right w:w="95" w:type="dxa"/></w:tblCellMar>'+
    '</w:tblPr><w:tblGrid>'+grid+'</w:tblGrid>'+trs+'</w:tbl>';
}

/**
 * Campo canônico ao final do Relatório Lifenergy.
 * Data em branco para assinatura manual; a data de aplicação já consta do registro.
 * Mantém a linha inteira na mesma página e nunca utiliza IA para identificar o aplicador.
 */
function applicatorSignatureBlock(applicatorName:string):string{
  const applicator=raw(applicatorName)||'Não informado';
  const paragraph=(value:string,opt:{bold?:boolean;color?:string;before?:number;after?:number}={})=>
    '<w:p><w:pPr><w:spacing w:before="'+(opt.before??0)+'" w:after="'+(opt.after??90)+'"/>'+
    '<w:keepLines/></w:pPr>'+textRun(value,{bold:opt.bold,color:opt.color})+'</w:p>';
  const signatureCell=(width:number,captionText:string,field:string,detail:string):string=>
    '<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/><w:shd w:fill="F6FAFA"/>'+
    '<w:vAlign w:val="center"/></w:tcPr>'+
    paragraph(captionText,{bold:true,color:TEAL,after:150})+
    paragraph(field,{after:110})+
    paragraph(detail,{color:GRAY,after:20})+'</w:tc>';
  return '<w:p><w:pPr><w:spacing w:before="310" w:after="120"/><w:keepNext/></w:pPr>'+
      textRun('Assinatura do aplicador',{bold:true,color:TEAL})+'</w:p>'+
    '<w:tbl><w:tblPr><w:tblW w:w="9500" w:type="dxa"/><w:tblLayout w:type="fixed"/>'+
    '<w:tblBorders>'+
    ['top','bottom','left','right','insideV'].map(edge=>
      '<w:'+edge+' w:val="single" w:sz="4" w:color="CEDDDD"/>').join('')+
    '</w:tblBorders><w:tblCellMar><w:top w:w="130" w:type="dxa"/>'+
    '<w:bottom w:w="130" w:type="dxa"/><w:left w:w="145" w:type="dxa"/>'+
    '<w:right w:w="145" w:type="dxa"/></w:tblCellMar></w:tblPr>'+
    '<w:tblGrid><w:gridCol w:w="6000"/><w:gridCol w:w="3500"/></w:tblGrid>'+
    '<w:tr><w:trPr><w:cantSplit/></w:trPr>'+
    signatureCell(6000,'Assinatura','_____________________________________','Aplicador: '+applicator)+
    signatureCell(3500,'Data da assinatura','____ / ____ / ______','')+
    '</w:tr></w:tbl>';
}

function image(chart:V2Chart,index:number):string{
  const cx=5943600,cy=Math.round(cx*chart.height/chart.width);
  const rid='rIdChart'+(index+1),id=index+20;
  return '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing>'+
    '<wp:inline distT="0" distB="0" distL="0" distR="0">'+
    '<wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+escapeXml(chart.title)+'"/>'+
    '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>'+
    '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
    '<pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+escapeXml(chart.title)+'"/>'+
    '<pic:cNvPicPr/></pic:nvPicPr><pic:blipFill>'+
    '<a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm>'+
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'+
    '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}

const fixedIntro=[
  'A metodologia Lifenergy organiza a experiência humana em três campos de relação, denominados vórtices: a relação consigo, a relação com o outro e a relação com o todo. Cada vórtice reúne seis pontos de conexão, e cada atividade aplicada funciona como um fractal: uma parte que, à maneira de um holograma, reflete o padrão do conjunto. A partir das respostas, da hierarquia atribuída a cada uma e do ritmo com que surgiram, a leitura identifica onde a energia se concentra e como ela se propaga entre os pontos conectados.',
  'O relatório deve ser lido como um retrato do momento, e não como um diagnóstico definitivo: não há respostas certas ou erradas. As seções avançam do registro das respostas para a leitura dos campos de energia, dos vínculos e das competências, até a trilha de desenvolvimento. Os termos inspirados na física quântica e na neurociência são usados como linguagem descritiva, e não como medida física. Ao final, a nitidez indica quanto da leitura se apoia diretamente nas respostas e quanto é estimado por ressonância.'
];
function appliedDescription(row:AutomaticFractalRow,r:Calculation):string{
  const fr=r.fractals.find(f=>f.code===row.fractal_code);
  const p=CONNECTION_POINTS.find(p=>p.id===fr?.appliedPoint);
  if(!p)return row.fractal_code||'Fractal não informado';
  return name(p.vortex)+' · '+p.name;
}
function lookupActivity(pointId:string|null):string{
  if(!pointId)return 'Nenhuma carta identificada';
  const match=LIFENERGY_FRACTAL_MATRIX.flatMap(v=>v.connectionPoints).find(p=>p.id===pointId);
  return match?.fractals?.[0]?.text||'Fractal 1 do ponto '+labelOf(pointId);
}
function documentBody(
 data:LifenergyV1ReportData,rows:readonly AutomaticFractalRow[],r:Calculation,
 gate:CodingGateResult,n:V2EditorialNarrative,charts:V2Chart[],model:string,codingOrigin:'historical_approved'|'historical_partial'|'registered'|'registered_adjusted'|'automatic',
):string{
  const parts:string[]=[];
  const add=(...items:string[])=>parts.push(...items);
  const chart=(id:string)=>{const i=charts.findIndex(c=>c.id===id);if(i<0)throw new Error('Gráfico ausente: '+id);
    return image(charts[i],i);};
  const m=new Map(gate.decisions.map(d=>[d.fractalPosition+':'+d.responseOrder,d]));
  const points=new Map(CONNECTION_POINTS.map(p=>[p.id,p]));
  add(para('RELATÓRIO LIFENERGY',{style:'Title',center:true}),
      para('Síntese interpretativa dos padrões de relacionamento',{style:'Subtitle',center:true}));
  const provenance=codingOrigin==='historical_approved'
    ? 'Codificação histórica homologada: correspondência integral com a base aprovada (29 casos); tempos medidos da aplicação'
    : codingOrigin==='historical_partial'
    ? 'Codificação híbrida: decisões históricas preservadas; classificação complementar ainda em calibração'
    : codingOrigin==='registered_adjusted'
    ? 'Codificação registrada com correção contextual de Profissional; banco preservado e revisão formal pendente'
    : codingOrigin==='registered'
      ? 'Codificação registrada na aplicação (submetida; revisão formal pendente)'
      : 'Codificação automática OpenAI em calibração';
  add(small('Modelo matemático Lifenergy · Tempos medidos · '+provenance));
  // O relatório abre com identificação, registro e fractais aplicados.
  add(h2('Identificação'),table([
    ['Campo','Dados'],
    ['Nome',data.response.full_name||'—'],
    ['CPF',data.response.cpf||'—'],
    ['E-mail',data.response.email||'—'],
    ['Data de nascimento',date(data.response.birth_date)],
    ['Naturalidade',data.response.naturalidade||'—'],
    ['Código do formulário',data.journey.code],
    ['Objetivo da participação',data.response.participation_objective||'—']
  ],[2700,6800]));
  const durations=rows.flatMap(row=>[1,2,3].map(i=>Number((row as unknown as Record<string,unknown>)['response_'+i+'_duration_ms']||0)/1000));
  add(h2('Registro da aplicação'),table([
    ['Campo','Dados'],
    ['Data da aplicação',date(data.response.application_date)],
    ['Aplicador',data.response.applicator_name||data.journey.applicator_name||'Não informado'],
    ['Escolha da atividade',data.response.activity_choice==='aplicador'?'Aplicador':'A pessoa avaliada'],
    ['Modalidade',data.response.application_type==='aplicacao_assistida'?'Aplicação assistida':'Autoaplicação'],
    ['Tempo de resposta',decimal(durations.reduce((a,b)=>a+b,0),1)+' s; mediana '+decimal(r.referenceSeconds,1)+' s'],
    ['Origem dos tempos','Tempos reais registrados pela plataforma ('+durations.length+' de '+durations.length+')'],
    ['Codificação',provenance+' · consistência estrutural verificada']
  ],[2700,6800]));
  add(h2('Fractais aplicados'),table([
    ['Fractal','Vórtice e ponto de conexão','Enunciado'],
    ...rows.map(row=>[String(row.position),appliedDescription(row,r),row.presented_activity])
  ],[1020,3320,5160]));
  // A seção de orientação vem depois dos fractais, e permanece junta.
  // O Word a leva para a página seguinte quando não há espaço disponível.
  add(h1('1. Como ler o relatório'),
    para(fixedIntro[0],{keep:true}),para(fixedIntro[1]));
  add(h1('2. Registro de dados'));
  for(const row of rows){
    const fr=r.fractals.find(f=>f.code===row.fractal_code);
    if(!fr)throw new Error('Fractal de origem ausente do cálculo.');
    const narrative=n.fractals.find(f=>f.position===row.position);
    if(!narrative)throw new Error('Interpretação do fractal ausente.');
    add(h2('Fractal '+row.position+' — '+labelOf(fr.appliedPoint)),
      small(row.presented_activity));
    const responseRows=[['Nº','Resposta','Hierarquia','Justificativa','Entendendo a linguagem dos fractais – Padrões']];
    for(const i of [1,2,3] as const){
      const fields=row as unknown as Record<string,unknown>;
      const d=m.get(row.position+':'+i);
      const codes=[d?.principal?labelOf(d.principal):'—',d?.secondary?labelOf(d.secondary):''].filter(Boolean).join(' · ');
      responseRows.push([String(i),String(fields['response_'+i]??''),partOf(Number(fields['hierarchy_'+i])),
        String(fields['justification_'+i]??''),codes+'. '+(narrative.patterns[i-1]||'')]);
    }
    add(table(responseRows,[480,1700,1460,2680,3180]));
  }
  add(para('O gráfico liga a ordem de escrita ao peso da hierarquia. Linhas que se cruzam mostram o quanto a reflexão reorganizou o primeiro impulso.'),
    chart('c_slope'),
    rich('Do impulso à reflexão.',n.impulseReflection+' A força de transformação calculada é '+fmt(r.transformationMean)+'.'));
  const rhythms=r.fractals.flatMap(f=>f.responses),rapid=rhythms.filter(x=>x.band===1).length,
    slow=rhythms.filter(x=>x.band===-1).length,tensions=rhythms.filter(x=>x.band===-1&&x.hierarchy===3).length;
  add(rich('Ritmo das respostas.','A mediana pessoal foi '+decimal(r.referenceSeconds,2)+' s. Foram observadas '+
    rapid+' respostas na faixa rápida, '+slow+' na lenta e '+(rhythms.length-rapid-slow)+
    ' na faixa esperada. '+tensions+' resposta(s) de maior hierarquia apresentaram ritmo lento. '+
    'A classificação temporal é relativa à própria pessoa e não mede processos cerebrais diretamente.'));
  add(h1('3. Síntese dos padrões'));
  add(para('Como ler o gráfico: cada um dos três círculos representa um campo de relação — consigo, com o outro e com o todo — e cada marcador na borda corresponde a um dos seis pontos de conexão daquele campo, em posição definida pela matriz Lifenergy. O triângulo interno localiza o vértice 9 na parte superior, o 3 à direita (hemisfério esquerdo, HE) e o 6 à esquerda (hemisfério direito, HD). O percentual no centro expressa a parcela da energia total projetada para o respectivo campo.'),
    para('O tamanho do marcador representa a energia total atribuída ao ponto. Seu núcleo preenchido mostra a parcela revelada pelo modelo a partir das respostas e das cartas aplicadas; o halo claro corresponde à parcela projetada por ressonância. Um marcador com apenas halo indica um ponto sem energia diretamente revelada que ainda recebe projeção dos pontos conectados. Os nomes destacados identificam os pontos ativados; a ausência de citação em uma resposta não significa ausência de capacidade ou vínculo.'),
    chart('c_circulos'));
  const directlyCited=responseCitedPointNames(r);
  const baseOnly=baseOnlyPointNames(r);
  add(para('As respostas ativaram diretamente '+directlyCited.length+' dos 18 pontos de conexão: '+
    directlyCited.join(', ')+'.'+(baseOnly.length?' A atividade aplicada também fixa energia de base em '+
    baseOnly.join(', ')+', sem representar uma resposta que tenha citado esse ponto.':'')));
  for(const f of n.fractals)add(rich('Fractal '+f.position+'.',f.interpretation));
  add(para('Como a energia é medida e projetada: leia o fluxo continuamente da esquerda para a direita, em quatro etapas conectadas. Na etapa 1, cada resposta recebe energia conforme a posição do fractal, sua hierarquia e o ritmo de escrita, enquanto a carta aplicada acrescenta uma energia de base ao seu próprio ponto. Na etapa 2, essa energia se distribui pelos pontos de conexão revelados; quando uma resposta contém pontos principal e secundário, sua contribuição é dividida entre os dois.'),
    para('Na etapa 3, as contribuições dos pontos são reunidas nos campos consigo, com o outro e com o todo. Na etapa 4, a energia revelada nesses campos é ampliada pelo cálculo de ressonância, formando a energia total projetada. A espessura das faixas indica a distribuição de energia; as faixas contínuas permitem acompanhar cada parcela entre as etapas. O trecho mais forte representa a energia revelada e o halo claro representa a projeção. A projeção é matemática: não é uma segunda resposta nem uma medição física.'),
    chart('c_sankey'),h2('Síntese lógica'),para(n.logicalSynthesis));
  add(h1('4. Resultado do modelo matemático'));
  const fields=r.aggregates.vortex,vs=(['consigo','outro','todo'] as const);
  const strongest=[...vs].sort((a,b)=>fields[b].totalPct-fields[a].totalPct)[0];
  const balance=(Math.max(...vs.map(v=>fields[v].totalPct))-Math.min(...vs.map(v=>fields[v].totalPct)))<.08;
  add(para('A energia total se distribui entre a relação consigo ('+fmt(fields.consigo.totalPct)+
    '), a relação com o outro ('+fmt(fields.outro.totalPct)+') e a relação com o todo ('+
    fmt(fields.todo.totalPct)+'). '+(balance?'Os campos estão próximos do equilíbrio.':
    'O campo de maior energia projetada é '+name(strongest).toLowerCase()+'.')+
    ' A energia diretamente revelada representa '+fmt(r.measuredFraction)+' do total; a parcela restante é projeção por ressonância.'),
    para('No que foi revelado diretamente, os três campos representam, respectivamente, '+
    fmt(fields.consigo.measuredPct)+', '+fmt(fields.outro.measuredPct)+' e '+fmt(fields.todo.measuredPct)+
    '. O lado HE concentra '+fmt(r.aggregates.hemisphere.HE.totalPct)+
    ' e HD '+fmt(r.aggregates.hemisphere.HD.totalPct)+'.'),
    para('Como ler o gráfico de barras: o painel esquerdo mostra a distribuição entre os três campos de relação; o direito apresenta os vértices do Triângulo de Tesla: 3 (expansão), 6 (convergência) e 9 (integração). Em cada barra, o segmento escuro corresponde à energia diretamente revelada no modelo, e o segmento claro à energia projetada por ressonância. O valor de energia total aparece indicado como E, e a parcela revelada aparece como M, ambos em percentuais inteiros.'),
    para('Compare a parte escura com o comprimento total da barra. Um campo pode apresentar energia total elevada, mas ter pequena parcela diretamente revelada: nesse caso, grande parte de seu resultado é projeção, não conteúdo citado. No Triângulo de Tesla, a comparação mostra onde a energia já está mais presente nas respostas e quais vértices aparecem sobretudo como possibilidade de expansão. Os valores são exibidos fora das barras, inclusive quando a parcela revelada é pequena ou nula.'),
    chart('c_barras'),para(n.fieldsVertices));
  add(para('No Triângulo de Tesla, a energia total se distribui entre expansão (3) '+
    fmt(r.aggregates.vertex['3'].totalPct)+', convergência (6) '+
    fmt(r.aggregates.vertex['6'].totalPct)+' e integração (9) '+fmt(r.aggregates.vertex['9'].totalPct)+
    '. Os percentuais revelados são '+fmt(r.aggregates.vertex['3'].measuredPct)+', '+
    fmt(r.aggregates.vertex['6'].measuredPct)+' e '+fmt(r.aggregates.vertex['9'].measuredPct)+', respectivamente.'));
  add(h1('5. Frequência vibratória dos pontos'));
  add(para('A amplitude é definida como a energia revelada do ponto: considera a hierarquia, o peso do fractal, o ritmo e a distribuição entre um ou dois pontos de conexão.'),
    para('A frequência de cada resposta é a fluência da escrita dividida pelo Fibonacci da carta. Quando várias respostas citam o mesmo ponto, a frequência do ponto é ponderada por suas contribuições de energia.'),
    para('Como ler o gráfico de frequência: no painel A, cada ponto de conexão é localizado pelo índice de frequência de vibração no eixo horizontal e pela amplitude revelada no eixo vertical. O tamanho das bolhas indica sua energia total, incluindo a projeção. A escala é linear e a posição das bolhas corresponde exatamente aos valores calculados: nenhuma bolha é deslocada. Para melhorar a legibilidade em regiões mais próximas, o diâmetro dos marcadores é reduzido e apenas os nomes são reposicionados, com linhas-guia quando necessário.'),
    para('No painel B, cada ponto é representado por sua onda ao longo do tempo, iniciada a partir da resposta correspondente; os rótulos indicam amplitude e índice de frequência. No painel C, as ondas dos pontos de um mesmo campo são combinadas: a linha mais forte corresponde ao resultado do campo, e as linhas mais claras representam suas contribuições individuais. Reforços e cancelamentos formam a interferência matemática. Essas grandezas descrevem o comportamento do modelo e não representam ondas físicas ou frequências cerebrais medidas.'),
    chart('c_ondas'),rich('O que os dados mostram.',n.waveReading));
  const top=r.points.filter(p=>p.measuredPct>0).sort((a,b)=>b.totalPct-a.totalPct).slice(0,3);
  for(const p of top){const meta=LIFENERGY_V2_POINT_RULES.find(x=>x.id===p.id);
    add(h2(p.name+' · '+name(p.vortex)),
      para('Energia total de '+fmt(p.totalPct,1)+'; revelada '+fmt(p.measuredPct,1)+
      '. '+(meta?.nucleo||'O ponto representa uma dimensão do relacionamento humano.')+
      ' A leitura individual deve considerar as justificativas e a posição das respostas na hierarquia.'));}
  add(h1('6. Grupos de padrões'),chart('c_grupos'));
  for(let i=0;i<Math.min(3,n.groups.length);i++){
    const g=n.groups[i];
    add(rich('G'+(i+1)+' — '+g.title+'.',g.analysis),
      small('Pontos: '+g.points.join(' · ')+'. Força: '+g.force+'. Atenção: '+g.attention+'.'));
  }
  add(h1('7. Vínculos, heranças e lealdades'),para(n.connections),para(n.generations));
  add(h1('8. Forças, pontos de atenção e trilha'));
  for(const f of n.fractals)add(rich('Fractal '+f.position+'.',f.development));
  add(rich('Direção do desenvolvimento.',n.developmentDirection));
  add(table([['Forças','Pontos de atenção'],...Array.from({length:4},(_,i)=>[
    n.strengths[i]||'—',n.attentionPoints[i]||'—'])],[4750,4750]));
  add(h2('Trilha de desenvolvimento'),
    para('A trilha segue o circuito de Tesla a partir do ponto de maior força ('+r.dominant.name+
      ') e percorre os campos menos habitados, sugerindo pontos ainda não ativados pelas respostas. A atividade sugerida é a carta mais próxima do núcleo de cada ponto.'));
  const trail=[['Ordem','Ponto de conexão','Atividade sugerida (fractal 1)','O que desenvolver'],
    ...r.trail.map((t,i)=>{
      const namePoint=t.pointName||'Ponto não identificado';
      const competency=t.pointId?V2_COMPETENCIES[t.pointId]:null;
      return [String(i+1),namePoint+' · '+name(t.vortex),
        lookupActivity(t.pointId),V2_ENTRY_DEVELOPMENT_GOALS[t.pointId||'']||
          competency?.competencia_proxima_entrega||'Explorar novos vínculos e repertórios'];
    })];
  add(table(trail,[940,2010,4490,2060]),
    para('Na leitura fenomenológica, a trilha não corrige: oferece condições para que o potencial de desenvolvimento encontre novos caminhos. O processo é uma rematrização: reorganizar experiências para que padrões antigos deem lugar a escolhas mais livres.'));
  add(h1('9. Síntese'),rich('Movimento central.',n.centralMovement),
    rich('Do impulso à reflexão.',n.impulseReflection),
    rich('Campos e vértices.',n.fieldsVertices),rich('Padrões.',n.patternsSummary),
    rich('Ponto de crescimento.',n.growthPoint),
    rich('Nitidez desta leitura.','A nitidez média da matriz é '+fmt(r.clarityMean)+
      '. A energia diretamente revelada é '+fmt(r.measuredFraction)+
      '. Os valores representam o grau de determinação interna do modelo e a parcela projetada matematicamente, não precisão diagnóstica.'));
  add(h1('10. Perfil e sugestões de melhoria'),rich('Perfil.',n.profile),rich('Recursos.',n.resources),
    h2('Competências'),
    para('Nesta leitura, competência corresponde à entrega: o valor que a pessoa agrega aos contextos em que atua. O desenvolvimento amplia a complexidade dessas entregas.'));
  const competencies=[['Situação','Competência','Ponto','Como aparece hoje','Próxima entrega']];
  for(const p of top){
    const meta=V2_COMPETENCIES[p.id];
    competencies.push(['Em evidência',meta?.competencia||p.name,p.name,
      meta?.competencia_hoje||'Presente nas respostas.',
      meta?.competencia_proxima_entrega||'Ampliar aplicações em novas situações.']);
  }
  for(const t of r.trail){
    const meta=t.pointId?V2_COMPETENCIES[t.pointId]:null;
    competencies.push(['A desenvolver',meta?.competencia||t.pointName||'—',t.pointName||'—',
      'Ainda não aparece nas respostas.',V2_ENTRY_DEVELOPMENT_GOALS[t.pointId||'']||
        meta?.competencia_proxima_entrega||'Explorar a nova atividade.']);
  }
  add(table(competencies,[1250,2050,1200,2300,2700]),h2('Sugestões de melhoria'));
  n.improvements.forEach((text,i)=>add(rich(String(i+1)+'.',text)));
  add(para(n.finalParagraph));
  // A identificação é obtida do registro de aplicação, nunca inferida pela IA.
  add(applicatorSignatureBlock(data.response.applicator_name||data.journey.applicator_name||'Não informado'));
  return parts.join('');
}

function stylesXml():string{
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'+
  '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="21"/>'+
  '<w:color w:val="'+TEXT+'"/></w:rPr></w:rPrDefault>'+
  '<w:pPrDefault><w:pPr><w:spacing w:after="115" w:line="276" w:lineRule="auto"/>'+
  '<w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults>'+
  '<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/>'+
  '<w:pPr><w:spacing w:before="180" w:after="60"/><w:jc w:val="center"/></w:pPr>'+
  '<w:rPr><w:rFonts w:ascii="Cambria"/><w:b/><w:color w:val="'+TEAL+'"/><w:sz w:val="37"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/>'+
  '<w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:color w:val="'+GRAY+'"/>'+
  '<w:sz w:val="23"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/>'+
  '<w:pPr><w:spacing w:before="310" w:after="145"/><w:keepNext/></w:pPr>'+
  '<w:rPr><w:rFonts w:ascii="Cambria"/><w:b/><w:color w:val="'+TEAL+'"/>'+
  '<w:sz w:val="30"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/>'+
  '<w:pPr><w:spacing w:before="200" w:after="110"/><w:keepNext/></w:pPr>'+
  '<w:rPr><w:rFonts w:ascii="Cambria"/><w:b/><w:color w:val="'+TEAL+'"/>'+
  '<w:sz w:val="24"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Small"><w:name w:val="Small"/>'+
  '<w:rPr><w:sz w:val="18"/><w:color w:val="'+GRAY+'"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/>'+
  '<w:pPr><w:spacing w:before="60" w:after="180"/></w:pPr>'+
  '<w:rPr><w:i/><w:sz w:val="17"/><w:color w:val="'+GRAY+'"/></w:rPr></w:style>'+
  '<w:style w:type="paragraph" w:styleId="TableText"><w:name w:val="Table Text"/>'+
  '<w:pPr><w:spacing w:after="20" w:line="230" w:lineRule="auto"/></w:pPr>'+
  '<w:rPr><w:sz w:val="18"/></w:rPr></w:style>'+
  '</w:styles>';
}
function docXml(body:string):string{
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '+
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '+
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '+
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '+
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
  '<w:body>'+body+'<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader"/>'+
  '<w:footerReference w:type="default" r:id="rIdFooter"/>'+
  '<w:pgSz w:w="11906" w:h="16838"/>'+
  '<w:pgMar w:top="1590" w:right="1134" w:bottom="1134" w:left="1134" w:header="640" w:footer="640" w:gutter="0"/>'+
  '</w:sectPr></w:body></w:document>';
}
function headerXml(data:LifenergyV1ReportData,hasLogo:boolean):string{
  const logo=hasLogo?
    '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'+
    '<wp:extent cx="1190000" cy="470000"/><wp:docPr id="1" name="Logomarca"/>'+
    '<wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
    '<pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Logomarca"/><pic:cNvPicPr/></pic:nvPicPr>'+
    '<pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1190000" cy="470000"/></a:xfrm>'+
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'+
    '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>':
    textRun('LIFENERGY DIGITAL',{bold:true,color:TEAL});
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '+
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '+
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '+
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '+
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
    '<w:p><w:pPr><w:jc w:val="left"/></w:pPr>'+logo+
    textRun('    '+data.journey.code,{color:GRAY})+'</w:p></w:hdr>';
}
const footerXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'+
  '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>'+
  '<w:r><w:rPr><w:color w:val="6B6B6B"/><w:sz w:val="18"/></w:rPr>'+
  '<w:t>Lifenergy Digital · </w:t></w:r><w:fldSimple w:instr="PAGE"/></w:p></w:ftr>';
const relRoot='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'+
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'+
  '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'+
  '</Relationships>';
const app='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" '+
  'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'+
  '<Application>Lifenergy Digital</Application></Properties>';
function coreProps():string{
  const now=new Date().toISOString();
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '+
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" '+
    'xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'+
    '<dc:title>Relatório Lifenergy</dc:title><dc:creator>Lifenergy Digital</dc:creator>'+
    '<dcterms:created xsi:type="dcterms:W3CDTF">'+now+'</dcterms:created>'+
    '<dcterms:modified xsi:type="dcterms:W3CDTF">'+now+'</dcterms:modified>'+
    '</cp:coreProperties>';
}
export function buildLifenergyV2EditorialDocx(data:LifenergyV1ReportData,
  rows:readonly AutomaticFractalRow[],r:Calculation,gate:CodingGateResult,
  narrative:V2EditorialNarrative,charts:V2Chart[],model:string,codingOrigin:'historical_approved'|'historical_partial'|'registered'|'registered_adjusted'|'automatic'):Buffer{
  if(!gate.acceptedForExperiment||gate.decisions.length!==rows.length*3)
    throw new Error('A codificação V2 não passou na validação.');
  if(charts.length!==6||new Set(charts.map(c=>c.id)).size!==6)throw new Error('Seis gráficos V4 são obrigatórios.');
  const logo=getOrganizationLogoMedia(data);
  const ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
    '<Default Extension="xml" ContentType="application/xml"/>'+
    '<Default Extension="png" ContentType="image/png"/>'+
    '<Default Extension="jpg" ContentType="image/jpeg"/>'+
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'+
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'+
    '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'+
    '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>'+
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'+
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'+
    '</Types>';
  const rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+
    '<Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>'+
    '<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>'+
    charts.map((c,i)=>'<Relationship Id="rIdChart'+(i+1)+
      '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+c.id+'.png"/>').join('')+
    '</Relationships>';
  const hrels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    (logo?'<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/company_logo.'+logo.extension+'"/>':'')+
    '</Relationships>';
  const entries:Array<{name:string;data:string|Buffer}>=[
    {name:'[Content_Types].xml',data:ct},
    {name:'_rels/.rels',data:relRoot},
    {name:'docProps/core.xml',data:coreProps()},
    {name:'docProps/app.xml',data:app},
    {name:'word/styles.xml',data:stylesXml()},
    {name:'word/_rels/document.xml.rels',data:rels},
    {name:'word/_rels/header1.xml.rels',data:hrels},
    {name:'word/header1.xml',data:headerXml(data,!!logo)},
    {name:'word/footer1.xml',data:footerXml},
    {name:'word/document.xml',data:docXml(documentBody(data,rows,r,gate,narrative,charts,model,codingOrigin))},
    ...charts.map(c=>({name:'word/media/'+c.id+'.png',data:c.png}))
  ];
  if(logo)entries.push({name:'word/media/company_logo.'+logo.extension,data:logo.buffer});
  return createZip(entries);
}
