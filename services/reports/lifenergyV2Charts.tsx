/**
 * Seis gráficos do relatório Lifenergy V2 V4.
 * Renderizados em PNG pela infraestrutura next/og já presente no Next.js.
 * Todos os traçados e percentuais vêm exclusivamente do cálculo determinístico.
 */
import { ImageResponse } from 'next/og';
import { createElement as h } from 'react';
import type { calculateLifenergyV2 } from '../mathV2/core';
import { CONNECTION_POINTS } from '../mathV2/matrix';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import type { AutomaticFractalRow } from '../mathV2/automaticCodingEngine';
import { groupDescriptor } from './lifenergyV2Groups';

type Calculation=ReturnType<typeof calculateLifenergyV2>;
type N=ReturnType<typeof h>;
type Fractal=Calculation['fractals'][number];
const COLORS:{[key:string]:string}={consigo:'#3A86C8',outro:'#D9A21B',todo:'#8E7CC3'};
const LIGHT:{[key:string]:string}={consigo:'#C9DDF0',outro:'#F4E4BC',todo:'#DDD7EE'};
const INK='#1F343A',TEAL='#0F6E6E',GRAY='#64717C',BORDER='#DCE4E7';
const fmt=(n:number,_d=0)=>Number.isFinite(n)?Math.round(n*100)+'%':'—';
const num=(n:number,_d=0)=>Number.isFinite(n)?String(Math.round(n)):'—';
const pt=(id:string)=>CONNECTION_POINTS.find(p=>p.id===id);
const vname=(v:string)=>v==='consigo'?'Consigo':v==='outro'?'Outro':'Todo';
const short=(v:unknown,max=36)=>{const s=String(v??'').replace(/\s+/g,' ').trim();return s.length>max?s.slice(0,max-1)+'…':s;};
const e=(name:string,props:Record<string,unknown>,...children:Array<N|string|number|null|false>):N=>h(name,props,...children);
const R=(x:number,y:number,w:number,height:number,fill:string,rx=0,other:Record<string,unknown>={}):N=>e('rect',{x,y,width:w,height,fill,rx,...other});
const L=(x1:number,y1:number,x2:number,y2:number,stroke:string,width=2,dash?:string):N=>e('line',{x1,y1,x2,y2,stroke,strokeWidth:width,...(dash?{strokeDasharray:dash}:{})});
const C=(cx:number,cy:number,r:number,fill:string,other:Record<string,unknown>={}):N=>e('circle',{cx,cy,r,fill,...other});
const P=(d:string,stroke:string,width:number,fill='none',other:Record<string,unknown>={}):N=>e('path',{d,stroke,strokeWidth:width,fill,...other});
const T=(x:number,y:number,value:unknown,size=16,fill=INK,weight=400,anchor='start'):N=>
  e('text',{x,y,fill,fontFamily:'Arial, sans-serif',fontSize:size,fontWeight:weight,textAnchor:anchor},String(value??''));
const wrap=(value:unknown,limit=42,lines=3):string[]=>{
  const words=String(value??'').replace(/\s+/g,' ').split(' ');const result:string[]=[];let line='';
  for(const word of words){if((line+' '+word).trim().length>limit&&line){result.push(line);line=word;}else line=(line+' '+word).trim();}
  if(line)result.push(line);
  if(result.length>lines){result.length=lines;result[lines-1]=short(result[lines-1],limit-2)+'…';}
  return result;
};
const texts=(x:number,y:number,value:unknown,limit=47,lines=3,size=16,fill=INK,step=24)=>wrap(value,limit,lines).map((line,i)=>T(x,y+i*step,line,size,fill));
const canvas=(w:number,height:number,elements:N[]):N=>
  e('svg',{xmlns:'http://www.w3.org/2000/svg',width:w,height,viewBox:'0 0 '+w+' '+height},
    R(0,0,w,height,'#FFFFFF'),...elements);
function frame(title:string,subtitle:string,w=1100,height=520):N[]{
  return [T(27,33,title,23,INK,700),...(subtitle?[T(27,59,subtitle,14,GRAY)]:[])];
}
// Serialização de SVG sem react-dom/server: o Next.js proíbe importar esse módulo
// de rotas App Router durante a compilação Turbopack.
const SVG_NAMES: Record<string,string> = {
  viewBox:'viewBox',strokeWidth:'stroke-width',strokeOpacity:'stroke-opacity',
  strokeDasharray:'stroke-dasharray',fillOpacity:'fill-opacity',textAnchor:'text-anchor',fontFamily:'font-family',
  fontSize:'font-size',fontWeight:'font-weight',
};
function svgEscape(value:unknown):string {
  return String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}
function svgMarkup(node:unknown):string {
  if(node==null || node===false || node===true)return '';
  if(Array.isArray(node))return node.map(svgMarkup).join('');
  if(typeof node==='string'||typeof node==='number')return svgEscape(node);
  if(typeof node!=='object')return '';
  const element=node as {type:unknown;props?:Record<string,unknown>};
  if(typeof element.type!=='string' ||
    !['svg','rect','circle','line','path','text'].includes(element.type))
    throw new Error('Elemento SVG desconhecido no relatório V2.');
  const properties=element.props||{};
  const attributes=Object.entries(properties).filter(([key,value])=>
    key!=='children' && value!==undefined && value!==null && value!==false)
    .map(([key,value])=>' '+(SVG_NAMES[key]||key)+'="'+svgEscape(value)+'"').join('');
  return '<'+element.type+attributes+'>'+svgMarkup(properties.children)+'</'+element.type+'>';
}
type VectorText={x:number;y:number;content:string;size:number;fill:string;weight:number;anchor:string};
function diagramParts(node:unknown):{shapes:string;labels:VectorText[]} {
  const labels:VectorText[]=[];
  const walk=(item:unknown):string=>{
    if(item==null||item===false||item===true)return '';
    if(Array.isArray(item))return item.map(walk).join('');
    if(typeof item==='string'||typeof item==='number')return svgEscape(item);
    if(typeof item!=='object')return '';
    const e=item as {type:unknown;props?:Record<string,unknown>};
    if(typeof e.type!=='string'||!['svg','rect','circle','line','path','text'].includes(e.type))
      throw new Error('Elemento SVG desconhecido no gráfico.');
    const p=e.props||{};
    if(e.type==='text'){
      labels.push({
        x:Number(p.x),y:Number(p.y),content:String(p.children??''),
        size:Number(p.fontSize||16),fill:String(p.fill||INK),
        weight:Number(p.fontWeight||400),anchor:String(p.textAnchor||'start')
      });
      return '';
    }
    const attrs=Object.entries(p).filter(([k,v])=>k!=='children'&&v!==null&&v!==undefined&&v!==false)
      .map(([k,v])=>' '+(SVG_NAMES[k]||k)+'="'+svgEscape(v)+'"').join('');
    return '<'+e.type+attrs+'>'+walk(p.children)+'</'+e.type+'>';
  };
  return {shapes:walk(node),labels};
}
async function encode(svg:N,width:number,height:number):Promise<Buffer>{
  // Fonte renderizada como texto HTML pelo Satori; SVG traz apenas formas.
  // O renderer anterior do Sharp transformava letras em quadrados no DOCX.
  const {shapes,labels}=diagramParts(svg);
  const scale=1.8;
  const W=Math.round(width*scale),H=Math.round(height*scale);
  const vectorSrc='data:image/svg+xml;base64,'+Buffer.from(shapes,'utf8').toString('base64');
  const shapesImage=h('img',{
    src:vectorSrc,alt:'Estrutura vetorial do gráfico',
    style:{position:'absolute',top:0,left:0,width:W,height:H}
  });
  const textLabels=labels.map((l,i)=>{
    const anchor=l.anchor==='middle'?'center':l.anchor==='end'?'flex-end':'flex-start';
    const box=l.anchor==='middle'?340:l.anchor==='end'?340:Math.min(680,Math.max(160,width-l.x));
    const start=l.anchor==='middle'?l.x-box/2:l.anchor==='end'?l.x-box:l.x;
    return h('div',{key:'txt-'+i,style:{
      position:'absolute',display:'flex',
      top:Math.round((l.y-l.size*.82)*scale),left:Math.round(start*scale),
      width:Math.round(box*scale),height:Math.round(l.size*1.45*scale),
      justifyContent:anchor,alignItems:'center',
      fontFamily:'Arial, sans-serif',fontSize:Math.round(l.size*scale),
      fontWeight:l.weight,color:l.fill,whiteSpace:'nowrap',overflow:'hidden'
    }},l.content);
  });
  const root=h('div',{style:{display:'flex',position:'relative',
    backgroundColor:'#FFFFFF',width:W,height:H}},shapesImage,...textLabels);
  const response=new ImageResponse(root,{width:W,height:H});
  const png=Buffer.from(await response.arrayBuffer());
  if(png.length<1500||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')
    throw new Error('Gráfico V2 não renderizado corretamente.');
  return png;
}
function slope(rows:readonly AutomaticFractalRow[]):N{
  const w=1100,height=430,a=frame('Ordem espontânea × hierarquia',
    'Linhas cruzadas indicam reorganização entre a escrita e o peso atribuído.',w,height);
  rows.forEach((row,j)=>{
    const panelW=rows.length===1?680:rows.length===2?500:340;
    const gap=18,x=rows.length===1?210:rows.length===2?45+j*520:16+j*362;
    const color=COLORS[['consigo','outro','todo'][j]]||TEAL;
    a.push(T(x+18,115,'Fractal '+row.position+' · '+(pt(row.connection_point??'')?.name||'Ponto'),18,color,700),
      T(x+18,145,'Ordem de escrita',13,GRAY),T(x+panelW-17,145,'Peso na hierarquia',13,GRAY,500,'end'));
    const left=x+195,right=x+panelW-55;
    for(let i=1;i<=3;i++){
      const y1=171+(i-1)*82;
      const hierarchy=Number((row as unknown as Record<string,unknown>)['hierarchy_'+i]);
      const y2=171+(3-hierarchy)*82;
      const thick=hierarchy===3?5:2.5;
      a.push(L(left,y1,right,y2,color,thick),
        C(left,y1,7,'#FFFFFF',{stroke:color,strokeWidth:3}),
        C(right,y2,hierarchy===3?10:7,color),
        T(x+18,y1+5,String(i)+'º · '+short((row as unknown as Record<string,unknown>)['response_'+i],22),13,INK),
        T(right+11,y2+6,String(hierarchy),15,INK,700));
    }
  });
  a.push(T(28,410,'Esquerda: sequência registrada na aplicação. Direita: 3 = maior importância.',14,GRAY));
  return canvas(w,height,a);
}
function circles(r:Calculation):N{
  const w=1100,height=495,a=frame('Distribuição da energia nos três campos de relação',
    'Núcleo cheio: revelada · halo claro: ressonância projetada · triângulo 3–6–9.',w,height);
  const panels=[{x:205,v:'consigo',title:'Vórtice 1 · Consigo'},
    {x:550,v:'outro',title:'Vórtice 2 · com o Outro'},
    {x:875,v:'todo',title:'Vórtice 3 · com o Todo'}];
  const cy=270,RAD=102;
  const degrees:{[key:number]:number}={1:60,2:0,4:-60,5:240,7:180,8:120};
  const max=Math.max(...r.points.map(p=>p.totalPct),1e-12);
  panels.forEach((panel,idx)=>{
    const {x,v,title}=panel;
    a.push(T(x,111,title,18,COLORS[v],700,'middle'),
      C(x,cy,RAD,'#FFFFFF',{stroke:COLORS[v],strokeWidth:2.8}));
    const tri=[90,-30,210].map(deg=>({
      x:x+RAD*.85*Math.cos(deg*Math.PI/180),
      y:cy-RAD*.85*Math.sin(deg*Math.PI/180)
    }));
    a.push(P('M'+tri[0].x+','+tri[0].y+' L'+tri[1].x+','+tri[1].y+
      ' L'+tri[2].x+','+tri[2].y+' Z','#ABB0B6',1.5,'none',{strokeDasharray:'6 5'}));
    ['9','3','6'].forEach((id,i)=>a.push(T(tri[i].x,tri[i].y+7,id,15,GRAY,700,'middle')));
    a.push(T(x,cy+9,fmt(r.aggregates.vortex[v as 'consigo'|'outro'|'todo'].totalPct,0),34,COLORS[v],700,'middle'));
    const nodes=r.points.filter(p=>p.vortex===v);
    nodes.forEach(node=>{
      const ang=degrees[node.position]*Math.PI/180;
      const nx=x+RAD*Math.cos(ang),ny=cy-RAD*Math.sin(ang);
      const outer=12+11*Math.sqrt(Math.max(0,node.totalPct)/max);
      const inner=outer*Math.sqrt(Math.min(1,node.measuredPct/(node.totalPct||1)));
      a.push(C(nx,ny,outer,LIGHT[v],{stroke:COLORS[v],strokeWidth:2}));
      if(inner>1)a.push(C(nx,ny,inner,COLORS[v]));
      const bold=node.revealed>0?700:400;
      const label=short(node.name,17);
      if(node.position===1)a.push(T(x+83,143,label,12,INK,bold,'middle'));
      if(node.position===8)a.push(T(x-83,143,label,12,INK,bold,'middle'));
      if(node.position===4)a.push(T(x+86,404,label,12,INK,bold,'middle'));
      if(node.position===5)a.push(T(x-86,404,label,12,INK,bold,'middle'));
      if(node.position===2)a.push(T(x+RAD+27,cy-17,label,12,INK,bold,'start'));
      if(node.position===7)a.push(T(x-RAD-27,cy+21,label,12,INK,bold,'end'));
    });
  });
  a.push(T(28,456,'O percentual no centro de cada círculo indica a energia total concentrada naquele campo; os nomes em negrito são pontos ativados.',13,GRAY),
    T(28,477,'Triângulo de Tesla: 9 no topo · 3 à direita (HE) · 6 à esquerda (HD).',13,GRAY));
  return canvas(w,height,a);
}
export function buildLifenergyV2SankeyGraphic(r:Calculation,rows:readonly AutomaticFractalRow[]):N{
  // Sankey por faixas preenchidas. A espessura representa a energia revelada;
  // cada parcela vai da resposta ao ponto e do ponto ao campo.
  const w=1100,height=645;
  const a=frame('Como a energia é medida e projetada',
    'Das respostas aos pontos, dos pontos aos campos, do revelado à ressonância.',w,height);
  const fields=['consigo','outro','todo'] as const;
  const active=r.points.filter(p=>p.revealed>1e-10).sort((x,y)=>
    fields.indexOf(x.vortex)-fields.indexOf(y.vortex) || y.revealed-x.revealed);
  type Link={id:string;amount:number;sourceIndex:number;sourceTop:number};
  type Src={label:string;vortex:string;links:Link[];amount:number;y:number};
  const src:Src[]=[];
  for(const fr of r.fractals){
    const code=fr.code;
    const row=rows.find(x=>x.fractal_code===code);
    const basePoint=pt(fr.appliedPoint);
    src.push({label:'F'+(src.length/4+1)+' · carta ('+(basePoint?.name||'—')+')',
      vortex:basePoint?.vortex||'consigo',amount:fr.P,y:0,links:[
        {id:fr.appliedPoint,amount:fr.P,sourceIndex:src.length,sourceTop:0}]});
    for(const rr of fr.responses){
      const targetIds=[rr.principal,...(rr.secondary?[rr.secondary]:[])];
      const fieldVortex=basePoint?.vortex||'consigo';
      const answer=row?(row as unknown as Record<string,unknown>)['response_'+rr.order]:'Resposta '+rr.order;
      const index=src.length;
      src.push({label:'F'+r.fractals.indexOf(fr)+'.R'+rr.order+
        ' · '+short(answer,23)+' ('+rr.hierarchy+')',
        vortex:fieldVortex,amount:rr.effectiveEnergy,y:0,
        links:targetIds.map(id=>({id,amount:rr.effectiveEnergy/targetIds.length,
          sourceIndex:index,sourceTop:0}))});
    }
  }
  // Substituir prefixos de fonte por F1, F2, F3 baseados na posição.
  src.forEach((source,i)=>{
    const fractal=Math.floor(i/4)+1;
    if(i%4===0)source.label='F'+fractal+' · carta ('+
      (pt(r.fractals[fractal-1]?.appliedPoint)?.name||'—')+')';
    else source.label='F'+fractal+' · '+short(source.label.replace(/^F\d+\.R\d+ · /,''),27);
  });
  const energy=Math.max(r.totalRevealed,1e-9);
  const scale=Math.min(305/energy,(422-src.length*7)/energy,
    (422-active.length*12)/energy);
  const fieldY={consigo:146,outro:286,todo:426};
  const pointState=new Map<string,{point:typeof active[number];y:number;next:number;height:number}>();
  // Cada faixa termina exatamente onde começa a etapa seguinte.
  // Barras: ponto = [444,454], campo = [751,770], projeção inicia em 896.
  const srcEnd=235,ptStart=444,pointBarWidth=10,ptEnd=ptStart+pointBarWidth;
  const fieldStart=751,fieldEnd=770,projStart=896;
  a.push(T(225,93,'1 · Medida',20,TEAL,700,'middle'),
    T(469,93,'2 · Pontos de conexão',19,TEAL,700,'middle'),
    T(752,93,'3 · Campo',19,TEAL,700,'middle'),
    T(953,93,'4 · Projeção',19,TEAL,700,'middle'),
    T(223,113,'resposta × hierarquia',12,GRAY,400,'middle'),
    T(470,113,'onde a energia se fixa',12,GRAY,400,'middle'),
    T(751,113,'energia revelada',12,GRAY,400,'middle'),
    T(951,113,'ressonância no campo',12,GRAY,400,'middle'));
  let yy=138;
  for(const source of src){
    source.y=yy;
    const thickness=Math.max(0,source.amount*scale);
    yy+=thickness+7;
    let offset=0;
    for(const link of source.links){link.sourceTop=source.y+offset;offset+=link.amount*scale;}
  }
  let py=145;
  for(const point of active){
    const size=point.revealed*scale;
    pointState.set(point.id,{point,y:py,next:py,height:size});
    py+=size+12;
  }
  const taperedRibbon=(
    x1:number,y1:number,thickness1:number,
    x2:number,y2:number,thickness2:number,color:string,alpha=.42
  ):N=>{
    if(!(x2>x1) || thickness1<0 || thickness2<0)
      throw new Error('Geometria Sankey V2 inválida.');
    const control=(x2-x1)*.47;
    const d='M'+x1+','+y1+
      ' C'+(x1+control)+','+y1+' '+(x2-control)+','+y2+' '+x2+','+y2+
      ' L'+x2+','+(y2+thickness2)+
      ' C'+(x2-control)+','+(y2+thickness2)+' '+(x1+control)+','+(y1+thickness1)+
      ' '+x1+','+(y1+thickness1)+' Z';
    return P(d,'none',0,color,{fillOpacity:alpha});
  };
  const ribbon=(x1:number,y1:number,x2:number,y2:number,thick:number,color:string,alpha=.42):N=>
    taperedRibbon(x1,y1,thick,x2,y2,thick,color,alpha);
  // 1 → 2: entrada de energia atribuída, por núcleo principal/secundário.
  for(const source of src){
    for(const link of source.links){
      const state=pointState.get(link.id);if(!state)continue;
      const depth=link.amount*scale;
      a.push(ribbon(srcEnd,link.sourceTop,ptStart,state.next,depth,COLORS[state.point.vortex],.38));
      state.next+=depth;
    }
  }
  // 2 → 3: os pontos de cada campo convergem para a mesma barra.
  for(const field of fields){
    const group=active.filter(p=>p.vortex===field);
    const total=group.reduce((n,p)=>n+p.revealed,0);
    const fieldTop=fieldY[field]+12;
    let offset=0;
    for(const point of group){
      const state=pointState.get(point.id)!;
      const thick=point.revealed*scale;
      a.push(ribbon(ptEnd,state.y,fieldStart,fieldTop+offset,thick,COLORS[field],.32));
      offset+=thick;
    }
    // O segmento 3→4 terá rigorosamente este mesmo ponto de partida (x,y,espessura).
    a.push(R(fieldStart,fieldTop,fieldEnd-fieldStart,Math.max(2,total*scale),COLORS[field],2));
  }
  for(const source of src){
    a.push(R(srcEnd-8,source.y,8,Math.max(2,source.amount*scale),
      COLORS[source.vortex]||TEAL,1),
      T(srcEnd-17,source.y+Math.min(18,source.amount*scale/2+5),source.label,12,INK,400,'end'));
  }
  for(const state of pointState.values()){
    a.push(R(ptStart,state.y,pointBarWidth,Math.max(2,state.height),COLORS[state.point.vortex],1),
      T(ptStart+16,state.y+Math.min(19,state.height/2+5),
        short(state.point.name,20),14,INK,700));
  }
  for(const field of fields){
    const agg=r.aggregates.vortex[field],y=fieldY[field],color=COLORS[field];
    const group=active.filter(p=>p.vortex===field);
    const revealedAtField=group.reduce((n,p)=>n+p.revealed,0)*scale;
    const fieldTop=y+12; // MESMO y da barra da etapa 3.
    const boxY=y-2,boxHeight=74;
    // O halo se alarga progressivamente na projeção.
    // A energia medida já alimentou a etapa 3; a projeção não inventa energia.
    const projectedThickness=Math.max(12,Math.min(64,agg.totalPct*165));
    const projectedTop=boxY+(boxHeight-projectedThickness)/2;
    const startThickness=Math.max(2,revealedAtField);
    // Banda clara inicia EXATAMENTE na borda direita da barra do campo e
    // alcança a borda esquerda da caixa de projeção, sem interrupção.
    a.push(taperedRibbon(fieldEnd,fieldTop,startThickness,
      projStart,projectedTop,projectedThickness,color,.27));
    // Núcleo mais forte, dentro do mesmo fluxo, indica o peso revelado.
    const coreStart=Math.max(2,startThickness*.48);
    const coreEnd=Math.max(2,projectedThickness*
      Math.min(1,agg.measuredPct/Math.max(agg.totalPct,1e-9))*.65);
    a.push(taperedRibbon(fieldEnd,fieldTop+(startThickness-coreStart)/2,coreStart,
      projStart,projectedTop+(projectedThickness-coreEnd)/2,coreEnd,color,.57));
    a.push(T(fieldStart+8,y-12,'Relação '+(field==='consigo'?'consigo':field==='outro'?'com o outro':'com o todo'),
      15,color,700));
    a.push(R(projStart,boxY,86,boxHeight,LIGHT[field],5,
      {stroke:color,strokeWidth:1.3,fillOpacity:.45}),
      R(projStart+9,boxY+27,
        68*Math.min(1,agg.measuredPct/Math.max(agg.totalPct,1e-9)),
        25,color,3),
      T(projStart+100,boxY+27,fmt(agg.totalPct),24,color,700),
      T(projStart+100,boxY+48,fmt(agg.measuredPct)+' revelado',14,GRAY));
  }
  a.push(T(26,606,'Largura das faixas: energia revelada de cada resposta, dividida entre ponto principal e secundário.',13,GRAY),
    T(26,627,'Núcleo escuro = revelado · halo claro = ressonância. A carta aplicada ilumina o seu próprio ponto.',13,GRAY));
  return canvas(w,height,a);
}
/** Gráfico de barras do item 4. Valores sempre fora das barras.
 * Os rótulos E/M independem da dimensão do segmento representado. */
export function buildLifenergyV2BarsGraphic(r:Calculation):N{
  const w=1100,height=475;
  const vs=['consigo','outro','todo'] as const;
  const bestField=[...vs].sort((a,b)=>r.aggregates.vortex[b].totalPct-r.aggregates.vortex[a].totalPct)[0];
  const bestVertex=['3','6','9'].sort((a,b)=>r.aggregates.vertex[b].measuredPct-r.aggregates.vertex[a].measuredPct)[0];
  const bestName=bestField==='consigo'?'O Consigo':bestField==='outro'?'O Outro':'O Todo';
  const vertexName=bestVertex==='3'?'a expansão (3)':bestVertex==='6'?'a convergência (6)':'a integração (9)';
  const a=frame(bestName+' concentra a energia; '+vertexName+' lidera no revelado',
    'E = energia total · M = energia diretamente revelada · números arredondados somente na apresentação.',w,height);
  const groups=[
    {title:'Campos de relação',x:30,items:['consigo','outro','todo'].map(k=>({
      label:vname(k),m:r.aggregates.vortex[k as 'consigo'|'outro'|'todo'].measuredPct,
      e:r.aggregates.vortex[k as 'consigo'|'outro'|'todo'].totalPct,color:COLORS[k],light:LIGHT[k]}))},
    {title:'Triângulo de Tesla',x:565,items:['3','6','9'].map(k=>({
      label:'Vértice '+k+' · '+(k==='3'?'Expansão':k==='6'?'Convergência':'Integração'),
      m:r.aggregates.vertex[k].measuredPct,e:r.aggregates.vertex[k].totalPct,
      color:TEAL,light:'#C7E0DF'}))}
  ];
  const barW=342;
  for(const group of groups){
    a.push(T(group.x,118,group.title,20,TEAL,700));
    for(let i=0;i<group.items.length;i++){
      const it=group.items[i],top=155+i*95,barY=top+22;
      const measuredWidth=barW*Math.max(0,Math.min(1,it.m));
      const totalWidth=barW*Math.max(0,Math.min(1,it.e));
      a.push(T(group.x,top,it.label,16,INK,700),
        R(group.x,barY,barW,26,'#F2F4F5',6),
        R(group.x,barY,totalWidth,26,it.light,6),
        R(group.x,barY,measuredWidth,26,it.color,measuredWidth>12?5:0));
      // Nunca esconder M% dentro de um segmento estreito:
      // E e M ficam permanentemente à direita, nas mesmas posições.
      const textX=group.x+barW+17;
      a.push(T(textX,barY+10,'E '+fmt(it.e),16,INK,700),
        T(textX,barY+33,'M '+fmt(it.m),16,it.color,700));
    }
  }
  a.push(T(30,456,'Toda medida é mostrada: mesmo quando a barra de M é pequena ou zero, seu valor aparece à direita.',14,GRAY));
  return canvas(w,height,a);
}
type WaveComponent={point:string;amp:number;f:number;t0:number;base:boolean};
function waveData(r:Calculation){
  const components:WaveComponent[]=[];
  for(const fr of r.fractals){
    components.push({point:fr.appliedPoint,amp:fr.P,f:0,t0:0,base:true});
    for(const rr of fr.responses){
      const ids=[rr.principal,...(rr.secondary?[rr.secondary]:[])];
      ids.forEach(id=>components.push({point:id,amp:rr.effectiveEnergy/ids.length,
        f:rr.frequency,t0:rr.start,base:false}));
    }
  }
  const maxStart=Math.max(...components.map(c=>c.t0));
  const frequencies=components.filter(c=>c.f>0).map(c=>c.f);
  const minFreq=frequencies.length?Math.min(...frequencies):.1;
  const tEnd=Math.min(100,maxStart+1.3/minFreq);
  const value=(id:string,t:number)=>components.filter(c=>c.point===id).reduce((sum,c)=>
    sum+(c.base?c.amp:t>=c.t0?c.amp*Math.sin(2*Math.PI*c.f*(t-c.t0)):0),0);
  return {components,tEnd,value};
}
export function buildLifenergyV2WavesGraphic(r:Calculation):N{
  // Três painéis, como na referência: A com grade cartesiana, B ondas isoladas,
  // C interferências em linhas independentes (sem sobreposição).
  const w=1100,height=1170;
  const a=frame('Frequência vibratória: amplitude, frequência e interferência',
    'Amplitude = energia revelada · frequência = fluência / Fibonacci · ondas calculadas por ponto.',w,height);
  const data=waveData(r);
  const pointList=r.points.filter(p=>p.measuredPct>1e-12)
    .sort((x,y)=>y.measuredPct-x.measuredPct);
  const maxShown=9;
  const shown=pointList.slice(0,maxShown);
  const frequency=(id:string)=>{
    const components=data.components.filter(c=>c.point===id&&!c.base);
    const energy=components.reduce((n,c)=>n+c.amp,0);
    return energy>0?components.reduce((n,c)=>n+c.f*c.amp,0)/energy:0;
  };
  const waveOffset=(id:string,t:number)=>{
    const baseline=data.components.filter(c=>c.point===id&&c.base).reduce((n,c)=>n+c.amp,0);
    return data.value(id,t)-baseline;
  };
  const curve=(values:(t:number)=>number,x:number,y:number,width:number,
    amplitude:number,steps=160):string=>{
    let path='';
    for(let i=0;i<=steps;i++){
      const t=i/steps*data.tEnd;
      const offset=Math.max(-amplitude,Math.min(amplitude,values(t)));
      path+=(i?' L':'M')+(x+width*i/steps)+','+(y-offset);
    }
    return path;
  };
  // A: escala não uniforme com faixa frequencial ampliada e ticks inteiros.
  // A posição verdadeira é marcada por um pequeno ponto, e qualquer
  // deslocamento anticollision da bolha aparece explicitamente com conector.
  const px=70,py=168,pw=440,ph=334;
  const measuredMax=Math.max(2,...pointList.map(p=>p.measuredPct*100));
  const totalMax=Math.max(1e-12,...pointList.map(p=>p.totalPct));
  const topY=Math.max(8,Math.ceil(measuredMax/2)*2);
  const maxF=Math.max(100,Math.ceil(Math.max(...pointList.map(p=>frequency(p.id)*100))/20)*20);
  const focusF=Math.max(20,Math.min(50,Math.round(maxF*.4)));
  const focusRatio=.73;
  const xFor=(index:number)=>px+pw*(index<=focusF
    ? focusRatio*index/focusF
    : focusRatio+(1-focusRatio)*(index-focusF)/(maxF-focusF));
  a.push(T(54,117,'A · Onde cada ponto vibra',21,INK,700),
    T(70,148,'Amplitude revelada (%) · faixa ampliada até f×100 '+focusF,13,GRAY));
  a.push(R(px,py,pw*focusRatio,ph,'#F5FAFC'));
  const ticks=[...new Set([0,Math.round(focusF/4),Math.round(focusF/2),
    Math.round(focusF*3/4),focusF,Math.round((focusF+maxF)/2),maxF])].sort((a,b)=>a-b);
  for(const tick of ticks){
    const x=xFor(tick);
    a.push(L(x,py,x,py+ph,tick===focusF?'#9ABCC7':'#E3E7E9',tick===focusF?2:1.1),
      T(x,py+ph+22,tick,12,GRAY,400,'middle'));
  }
  for(let i=0;i<=4;i++){
    const y=py+ph-i*ph/4;
    a.push(L(px,y,px+pw,y,'#E3E7E9',1.2),
      T(px-14,y+5,Math.round(i*topY/4),12,GRAY,400,'end'));
  }
  a.push(L(px,py,px,py+ph,'#8E989E',2),L(px,py+ph,px+pw,py+ph,'#8E989E',2),
    T(px+pw/2,py+ph+50,'Índice de frequência (f × 100)',14,GRAY,400,'middle'));
  const bubbles:Array<{id:string;x:number;y:number;cx:number;cy:number;r:number;name:string}>=[];

  for(const p of pointList){
    const anchorX=xFor(frequency(p.id)*100);
    const anchorY=py+ph*(1-p.measuredPct*100/topY);
    const radius=7+7*Math.sqrt(p.totalPct/totalMax);
    const candidates:Array<[number,number]>=[[0,0]];
    for(const d of [16,27,38,50,64,80,100,120,150]){
      for(let angle=0;angle<16;angle++){
        const theta=2*Math.PI*angle/16;
        candidates.push([Math.cos(theta)*d,Math.sin(theta)*d]);
      }
    }
    const free=candidates.find(([dx,dy])=>{
      const x=anchorX+dx,y=anchorY+dy;
      return x-radius>=px+4&&x+radius<=px+pw-4&&
        y-radius>=py+4&&y+radius<=py+ph-4&&
        bubbles.every(q=>Math.hypot(x-q.x,y-q.y)>=radius+q.r+5);
    });
    if(!free)throw new Error('Distribuição das bolhas excedeu o painel de frequências.');
    const [dx,dy]=free,x=anchorX+dx,y=anchorY+dy;
    bubbles.push({id:p.id,x,y,cx:anchorX,cy:anchorY,r:radius,name:p.name});
    if(Math.hypot(dx,dy)>1){
      a.push(L(anchorX,anchorY,x,y,'#9DAEB8',1.4));
      a.push(C(anchorX,anchorY,3,'#FFFFFF',{stroke:COLORS[p.vortex],strokeWidth:1.8}));
    }
    a.push(C(x,y,radius,LIGHT[p.vortex],{stroke:COLORS[p.vortex],strokeWidth:2.4}));
  }
  // Texto nunca ocupa a área de outra bolha; se necessário, usa linha-guia.
  const labelsPlaced:Array<{x:number;y:number;width:number}>=[];
  const lxMin=px+8,lxMax=px+pw+52,lyMin=py+18,lyMax=py+ph-8;
  const fits=(x:number,y:number,width:number)=>x>=lxMin&&x+width<=lxMax&&
    y>=lyMin&&y<=lyMax&&
    labelsPlaced.every(q=>x+width+6<=q.x||q.x+q.width+6<=x||
      y+5<=q.y-13||q.y+5<=y-13)&&
    bubbles.every(q=>{
      const nearestX=Math.max(x,Math.min(q.x,x+width));
      const nearestY=Math.max(y-13,Math.min(q.y,y+5));
      return Math.hypot(q.x-nearestX,q.y-nearestY)>=q.r+3;
    });
  for(const b of bubbles){
    const label=short(b.name,22),width=Math.max(42,label.length*7.5+5);
    const right=b.x+b.r+10,left=b.x-b.r-10-width;
    const candidates:Array<[number,number]>=[
      [right,b.y-9],[left,b.y-9],[right,b.y+22],[left,b.y+22],
      [right,b.y-32],[left,b.y-32],[right,b.y+42],[left,b.y+42],
      [right,b.y-53],[left,b.y+63]
    ];
    let spot=candidates.find(([x,y])=>fits(x,y,width));
    if(!spot){
      const free:Array<[number,number]>=[];
      for(const x of [lxMin,lxMin+145,lxMin+290]){
        for(let y=lyMin;y<=lyMax;y+=20)if(fits(x,y,width))free.push([x,y]);
      }
      free.sort((aa,bb)=>Math.abs(aa[1]-b.y)-Math.abs(bb[1]-b.y)||
        Math.abs(aa[0]-b.x)-Math.abs(bb[0]-b.x));
      spot=free[0];
    }
    if(!spot)throw new Error('Rótulo sem espaço livre no painel de frequências.');
    const [lx,ly]=spot;
    labelsPlaced.push({x:lx,y:ly,width});
    if(Math.hypot(lx-b.x,ly-b.y)>b.r+22)a.push(L(b.x,b.y,lx-3,ly-4,'#B5BFC4',1));
    a.push(T(lx,ly,label,13,INK,700));
  }
  a.push(T(605,117,'B · A onda de cada ponto no tempo',21,INK,700),
    T(605,144,'Ondas individuais · amplitude e índice de frequência inteiros',13,GRAY));
  const rowGap=48;
  shown.forEach((p,i)=>{
    const baseY=185+i*rowGap;
    const color=COLORS[p.vortex];
    a.push(T(605,baseY-9,short(p.name,23),14,color,700),
      T(1074,baseY+17,'A '+fmt(p.measuredPct)+'  ·  f×100 '+Math.round(frequency(p.id)*100),
        12,GRAY,400,'end'));
    a.push(L(748,baseY+12,958,baseY+12,'#E3E7E9',1));
    const peak=Math.max(1,...Array.from({length:90},(_,j)=>
      Math.abs(waveOffset(p.id,(j/89)*data.tEnd))));
    a.push(P(curve(t=>waveOffset(p.id,t)*Math.min(17/peak,18),748,
      baseY+12,210,18),color,2.6));
  });
  if(pointList.length>maxShown)a.push(T(610,632,
    'Apresentados '+maxShown+' dos '+pointList.length+
    ' pontos ativados por maior amplitude; demais constam na tabela de pontos.',12,GRAY));
  // C · Cada campo ocupa uma faixa própria, com ondulação individual suave e soma forte.
  a.push(L(30,653,1074,653,BORDER,1.5),
    T(52,692,'C · Interferência: onda resultante de cada campo',21,INK,700),
    T(52,716,'A linha forte é a soma; as linhas claras são as ondas de seus pontos.',13,GRAY));
  const fields=['consigo','outro','todo'] as const;
  const baselineY=[803,945,1087];
  for(let i=0;i<fields.length;i++){
    const field=fields[i],color=COLORS[field],by=baselineY[i];
    const ids=pointList.filter(p=>p.vortex===field).map(p=>p.id);
    const total=(t:number)=>ids.reduce((n,id)=>n+waveOffset(id,t),0);
    const peak=Math.max(1,...Array.from({length:140},(_,j)=>
      Math.abs(total(j/139*data.tEnd))));
    const multiplier=Math.min(41/peak,16);
    const activeNames=ids.map(id=>pt(id)?.name||id).join(' + ');
    a.push(T(52,by-26,'Relação '+(field==='consigo'?'consigo':field==='outro'?'com o outro':'com o todo'),
      18,color,700),
      T(52,by-5,short(activeNames,34),13,GRAY),
      T(52,by+21,'Energia revelada '+fmt(r.aggregates.vortex[field].measuredPct),13,GRAY),
      L(354,by,1060,by,'#E0E5E7',1));
    for(const id of ids){
      a.push(P(curve(t=>waveOffset(id,t)*multiplier,354,by,706,46),
        color,1,'none',{strokeOpacity:.23}));
    }
    a.push(P(curve(t=>total(t)*multiplier,354,by,706,46),color,3.8));
  }
  a.push(T(52,1149,'Eixo temporal: referência interna à mediana da aplicação; ondas matemáticas, não medidas físicas.',13,GRAY));
  return canvas(w,height,a);
}
export function buildLifenergyV2GroupsGraphic(
  n:V2EditorialNarrative,
  r:Calculation,
  rows:readonly AutomaticFractalRow[],
):N{
  // Fidelidade ao padrão editorial aprovado: dois quadros na primeira
  // linha e um na segunda, com texto integral e hierarquia legível.
  // Não truncar títulos, forças nem pontos de atenção.
  const w=1100,height=610;
  const a=frame('Três grupos de padrões organizam a leitura',
    'G1, G2 e G3 representam convergências de sentido entre respostas de vários fractais.',w,height);
  const colors=[TEAL,'#D9A21B','#8E7CC3'];
  const positions=[[26,86],[564,86],[26,354]];
  const revealedNames=new Set<string>(r.points
    .filter(p=>p.revealed>1e-10).map(p=>p.name));
  for(let i=0;i<Math.min(3,n.groups.length);i++){
    const g=n.groups[i],col=colors[i];
    const [x,y]=positions[i],width=510,heightCard=246;
    const title=g.title.replace(/^G[1-3]\s*[-–—:.]\s*/i,'');
    const relevant=g.points.filter(p=>revealedNames.has(p));
    const names=relevant.length?relevant.join(' · '):'Pontos não confirmados';
    const descriptor=groupDescriptor(relevant);
    const uniqueVortices=[...new Set(relevant
      .map(name=>CONNECTION_POINTS.find(p=>p.name===name)?.vortex)
      .filter((v):v is 'consigo'|'outro'|'todo'=>!!v))];
    const fallbackDescriptor='Campo'+(uniqueVortices.length===1?'':'s')+': '+
      (uniqueVortices.map(v=>v==='consigo'?'Consigo':v==='outro'?'Outro':'Todo').join(' + ')||'Não identificado');
    a.push(
      R(x,y,width,heightCard,'#FFFFFF',8,{stroke:col,strokeWidth:2}),
      R(x,y,width,50,i===0?'#E6F3F1':i===1?'#FFF5DF':'#F0ECF9',7),
      T(x+16,y+32,'G'+(i+1),25,col,700),
      ...texts(x+68,y+31,title,42,2,18,INK,19),
      ...texts(x+16,y+74,names,61,2,14,col,19),
      T(x+16,y+111,short(descriptor||fallbackDescriptor,68),12,GRAY),
      ...texts(x+16,y+134,g.shortText,54,2,14,INK,17),
      ...texts(x+16,y+181,'Força: '+g.force,54,2,13,TEAL,17),
      ...texts(x+16,y+220,'Atenção: '+g.attention,54,2,13,INK,17)
    );
  }
  return canvas(w,height,a);
}
export type V2Chart={id:string;title:string;png:Buffer;width:number;height:number};
export async function renderLifenergyV2Charts(rows:readonly AutomaticFractalRow[],r:Calculation,n:V2EditorialNarrative):Promise<V2Chart[]>{
  const items:Array<{id:string;title:string;w:number;height:number;image:N}>=[
    {id:'c_slope',title:'Da ordem espontânea à hierarquia',w:1100,height:430,image:slope(rows)},
    {id:'c_circulos',title:'Distribuição pelos campos e pontos de conexão',w:1100,height:498,image:circles(r)},
    {id:'c_sankey',title:'Fluxo da energia: medida, pontos, campos e projeção',w:1100,height:645,image:buildLifenergyV2SankeyGraphic(r,rows)},
    {id:'c_barras',title:'Energia diretamente revelada e ressonância',w:1100,height:475,image:buildLifenergyV2BarsGraphic(r)},
    {id:'c_ondas',title:'Frequência e ondas por ponto e por campo',w:1100,height:1170,image:buildLifenergyV2WavesGraphic(r)},
    {id:'c_grupos',title:'Grupos de padrões',w:1100,height:610,image:buildLifenergyV2GroupsGraphic(n,r,rows)},
  ];
  const out:V2Chart[]=[];
  // Sequencial: protege memória e CPU da função serverless.
  for(const item of items){
    const png=await encode(item.image,item.w,item.height);
    out.push({id:item.id,title:item.title,png,width:item.w,height:item.height});
  }
  return out;
}
