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

type Calculation=ReturnType<typeof calculateLifenergyV2>;
type N=ReturnType<typeof h>;
type Fractal=Calculation['fractals'][number];
const COLORS:{[key:string]:string}={consigo:'#3A86C8',outro:'#D9A21B',todo:'#8E7CC3'};
const LIGHT:{[key:string]:string}={consigo:'#C9DDF0',outro:'#F4E4BC',todo:'#DDD7EE'};
const INK='#1F343A',TEAL='#0F6E6E',GRAY='#64717C',BORDER='#DCE4E7';
const fmt=(n:number,d=1)=>Number.isFinite(n)?(n*100).toFixed(d).replace('.',',')+'%':'—';
const num=(n:number,d=1)=>Number.isFinite(n)?n.toFixed(d).replace('.',','):'—';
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
  strokeDasharray:'stroke-dasharray',textAnchor:'text-anchor',fontFamily:'font-family',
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
function sankey(r:Calculation,rows:readonly AutomaticFractalRow[]):N{
  const w=1100,height=590,a=frame('Como a energia é medida e projetada',
    'Das respostas aos pontos, dos pontos aos campos, do revelado à ressonância.',w,height);
  const active=r.points.filter(p=>p.revealed>0).sort((x,y)=>y.measuredPct-x.measuredPct);
  const y0=112,step=Math.min(38,400/Math.max(1,active.length));
  const groups=['consigo','outro','todo'];
  a.push(T(29,97,'1 · Medida',16,TEAL,700),T(308,97,'2 · Pontos',16,TEAL,700),
    T(686,97,'3 · Campo',16,TEAL,700),T(894,97,'4 · Projeção',16,TEAL,700));
  const nodes=new Map(active.map((p,i)=>[p.id,{x:314,y:y0+i*step+6,p}]));
  const sources:Array<{name:string;targets:string[];value:number;v:string}>=[];
  for(const fr of r.fractals){
    const point=pt(fr.appliedPoint);sources.push({name:'Carta · '+(point?.name||''),targets:[fr.appliedPoint],value:fr.P,v:point?.vortex||'consigo'});
    const row=rows.find(x=>x.fractal_code===fr.code);
    for(const rr of fr.responses){const target=[rr.principal,...(rr.secondary?[rr.secondary]:[])];
      sources.push({name:short(row?(row as unknown as Record<string,unknown>)['response_'+rr.order]:null,18),targets:target,
        value:rr.effectiveEnergy,v:pt(rr.principal)?.vortex||'consigo'});}
  }
  const sum=r.totalProjected||1;
  let sourceY=112;const srcStep=Math.min(39,410/Math.max(1,sources.length));
  for(const s of sources){
    const sy=sourceY+10;a.push(T(24,sy+5,short(s.name,24),12,INK));
    for(const target of s.targets){const dest=nodes.get(target as typeof active[number]['id']);if(!dest)continue;
      const label=pt(target);const col=COLORS[label?.vortex||s.v];
      const width=Math.max(2,24*(s.value/s.targets.length)/r.totalRevealed);
      a.push(P('M236,'+sy+' C272,'+sy+' 272,'+dest.y+' 308,'+dest.y,col,width,'none',{strokeOpacity:.30}));}
    sourceY+=srcStep;
  }
  for(const node of nodes.values()){
    const color=COLORS[node.p.vortex];
    a.push(R(309,node.y-8,15,Math.max(5,6+32*node.p.measuredPct/r.measuredFraction),color,2),
      T(332,node.y+4,short(node.p.name,21),12,INK));
    const field=groups.indexOf(node.p.vortex);
    a.push(P('M485,'+node.y+' C572,'+node.y+' 589,'+(170+field*132)+' 679,'+(170+field*132),
      color,Math.max(2,Math.min(20,node.p.measuredPct*110)),'none',{strokeOpacity:.28}));
  }
  groups.forEach((v,i)=>{
    const y=136+i*132,agg=r.aggregates.vortex[v as 'consigo'|'outro'|'todo'];
    a.push(R(682,y,152,66,LIGHT[v],9,{stroke:COLORS[v],strokeWidth:2}),
      T(694,y+26,vname(v),17,INK,700),T(694,y+49,'M '+fmt(agg.measuredPct),16,COLORS[v],700),
      P('M836,'+(y+35)+' C858,'+(y+35)+' 867,'+(y+35)+' 885,'+(y+35),
        COLORS[v],Math.max(3,agg.measuredPct*45),'none',{strokeOpacity:.25}),
      R(892,y,186,66,LIGHT[v],9,{stroke:COLORS[v],strokeWidth:1.5}),
      R(892,y,186*agg.measuredPct/Math.max(.001,agg.totalPct),66,COLORS[v],0),
      T(907,y+25,'E '+fmt(agg.totalPct),17,TEAL,700),
      T(907,y+49,'M '+fmt(agg.measuredPct),15,INK));
  });
  a.push(T(26,563,'Largura das ligações ∝ energia diretamente revelada. A carta aplicada ilumina o seu próprio ponto.',13,GRAY));
  return canvas(w,height,a);
}
function bars(r:Calculation):N{
  const w=1100,height=455;
  const vs=['consigo','outro','todo'] as const;
  const bestField=[...vs].sort((a,b)=>r.aggregates.vortex[b].totalPct-r.aggregates.vortex[a].totalPct)[0];
  const bestVertex=['3','6','9'].sort((a,b)=>r.aggregates.vertex[b].measuredPct-r.aggregates.vertex[a].measuredPct)[0];
  const bestName=bestField==='consigo'?'O Consigo':bestField==='outro'?'O Outro':'O Todo';
  const vertexName=bestVertex==='3'?'a expansão (3)':bestVertex==='6'?'a convergência (6)':'a integração (9)';
  const a=frame(bestName+' concentra a energia; '+vertexName+' lidera no revelado',
    'Trecho escuro: energia medida · trecho claro: ressonância · percentual: energia total.',w,height);
  const groups=[{title:'Campos de relação',x:30,items:['consigo','outro','todo'].map(k=>({
    label:vname(k),m:r.aggregates.vortex[k as 'consigo'|'outro'|'todo'].measuredPct,
    e:r.aggregates.vortex[k as 'consigo'|'outro'|'todo'].totalPct,color:COLORS[k],light:LIGHT[k]}))},
  {title:'Triângulo de Tesla',x:565,items:['3','6','9'].map(k=>({
    label:k+' · '+(k==='3'?'Expansão':k==='6'?'Convergência':'Integração'),
    m:r.aggregates.vertex[k].measuredPct,e:r.aggregates.vertex[k].totalPct,
    color:TEAL,light:'#C7E0DF'}))}];
  for(const group of groups){
    a.push(T(group.x,116,group.title,20,TEAL,700));
    for(let i=0;i<group.items.length;i++){
      const it=group.items[i],y=162+i*85;
      a.push(T(group.x,y,it.label,16,INK,600));
      const barW=390,actual=barW*it.m,full=barW*it.e;
      a.push(R(group.x,y+14,barW,28,'#F2F4F5',7),
        R(group.x,y+14,full,28,it.light,7),
        R(group.x,y+14,actual,28,it.color,7),
        T(group.x+barW+15,y+35,fmt(it.e),16,INK,700));
      if(actual>47)a.push(T(group.x+7,y+34,fmt(it.m),13,'#FFFFFF',700));
    }
  }
  a.push(T(31,429,'E% = energia total, M% = medida diretamente. A diferença representa ressonância.',14,GRAY));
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
function waves(r:Calculation):N{
  const w=1100,height=790,a=frame('Frequência vibratória: amplitude, ritmo e interferência',
    'A: distribuição · B: ondas por ponto · C: composição das ondas em cada campo.',w,height);
  const data=waveData(r),points=r.points.filter(p=>p.measuredPct>0).sort((x,y)=>y.measuredPct-x.measuredPct);
  const active=points.slice(0,6);
  a.push(T(30,104,'A  ·  Amplitude e frequência',18,TEAL,700));
  const plotX=60,plotY=128,plotW=440,plotH=184;
  a.push(L(plotX,plotY+plotH,plotX+plotW,plotY+plotH,BORDER,2),
    L(plotX,plotY,plotX,plotY+plotH,BORDER,2));
  const maxima=Math.max(...points.map(p=>p.measuredPct),.01);
  const freq=(id:string)=>{
    const c=data.components.filter(c=>c.point===id&&!c.base);
    return c.length?c.reduce((a,x)=>a+x.f*x.amp,0)/c.reduce((a,x)=>a+x.amp,0):0;
  };
  const maxF=Math.max(.5,...points.map(p=>freq(p.id)));
  for(const p of points){const fx=plotX+plotW*(freq(p.id)/maxF),fy=plotY+plotH*(1-p.measuredPct/maxima);
    a.push(C(fx,fy,6+15*Math.sqrt(p.totalPct/.15),LIGHT[p.vortex],
      {stroke:COLORS[p.vortex],strokeWidth:2.5}),T(fx+11,fy-9,short(p.name,18),12,INK));}
  a.push(T(60,330,'Frequência calculada a partir do tempo de escrita',13,GRAY));
  a.push(T(570,104,'B  ·  Ondas dos pontos ativados',18,TEAL,700));
  active.forEach((p,i)=>{
    const x0=571,y0=135+i*56,plotWidth=477;
    a.push(T(x0,y0+9,short(p.name,24),12,COLORS[p.vortex],700),
      T(x0+300,y0+9,'M '+fmt(p.measuredPct)+' · f '+num(freq(p.id),2),11,GRAY));
    let d='';const baseY=y0+32;
    for(let s=0;s<=72;s++){const t=s/72*data.tEnd;
      const yy=baseY-Math.max(-20,Math.min(20,data.value(p.id,t)*12));
      d+=(s?' L':'M')+(x0+s/72*plotWidth)+','+yy;}
    a.push(L(x0,baseY,x0+plotWidth,baseY,'#E7EDEE',1),P(d,COLORS[p.vortex],2.2));
  });
  a.push(T(30,392,'C  ·  Interferência por campo',18,TEAL,700));
  (['consigo','outro','todo'] as const).forEach((v,i)=>{
    const y=431+i*107,ids=points.filter(p=>p.vortex===v).map(p=>p.id),x0=35,pw=1010;
    a.push(T(36,y-4,vname(v)+' · M '+fmt(r.aggregates.vortex[v].measuredPct),16,COLORS[v],700),
      L(x0,y+49,x0+pw,y+49,'#E7EDEE',1));
    let sumPath='';
    for(let s=0;s<=145;s++){const t=s/145*data.tEnd,
      total=ids.reduce((acc,id)=>acc+data.value(id,t),0),yy=y+49-Math.max(-35,Math.min(35,total*12));
      sumPath+=(s?' L':'M')+(x0+s/145*pw)+','+yy;}
    a.push(P(sumPath,COLORS[v],3));
    for(const id of ids.slice(0,5)){
      let d='';for(let s=0;s<=100;s++){const t=s/100*data.tEnd,yy=y+49-Math.max(-31,Math.min(31,data.value(id,t)*12));
        d+=(s?' L':'M')+(x0+s/100*pw)+','+yy;}
      a.push(P(d,COLORS[v],.9,'none',{strokeOpacity:.19}));}
  });
  a.push(T(30,763,'Eixo horizontal: tempo relativo à mediana pessoal; ondas calculadas e não medidas físicas.',13,GRAY));
  return canvas(w,height,a);
}
function groupsGraphic(n:V2EditorialNarrative):N{
  const w=1100,height=560,a=frame('Três grupos de padrões organizam a leitura',
    'Cada grupo reúne pontos ativados nas respostas que compartilham o mesmo sentido.',w,height);
  const colors=[TEAL,'#D9A21B','#8E7CC3'],positions=[[27,87],[564,87],[27,315]];
  n.groups.slice(0,3).forEach((g,i)=>{
    const [x,y]=positions[i],col=colors[i],width=507,height=205;
    a.push(R(x,y,width,height,'#FFFFFF',12,{stroke:col,strokeWidth:2}),
      R(x,y,width,45,i===0?'#E4F2F1':i===1?'#FFF5D8':'#F1EBFC',11),
      T(x+17,y+30,'G'+(i+1)+' · '+short(g.title.replace(/^G[1-3]\s*[-–—:.]\s*/i,''),35),20,col,700));
    a.push(...texts(x+17,y+72,g.points.join(' · '),53,2,15,col,23));
    a.push(...texts(x+17,y+117,g.shortText,58,2,14,INK,20));
    a.push(T(x+17,y+167,'Força: '+short(g.force,44),14,TEAL,700),
      T(x+17,y+190,'Atenção: '+short(g.attention,43),14,GRAY,500));
  });
  return canvas(w,height,a);
}
export type V2Chart={id:string;title:string;png:Buffer;width:number;height:number};
export async function renderLifenergyV2Charts(rows:readonly AutomaticFractalRow[],r:Calculation,n:V2EditorialNarrative):Promise<V2Chart[]>{
  const items:Array<{id:string;title:string;w:number;height:number;image:N}>=[
    {id:'c_slope',title:'Da ordem espontânea à hierarquia',w:1100,height:430,image:slope(rows)},
    {id:'c_circulos',title:'Distribuição pelos campos e pontos de conexão',w:1100,height:498,image:circles(r)},
    {id:'c_sankey',title:'Fluxo da energia: medida, pontos, campos e projeção',w:1100,height:590,image:sankey(r,rows)},
    {id:'c_barras',title:'Energia diretamente revelada e ressonância',w:1100,height:455,image:bars(r)},
    {id:'c_ondas',title:'Frequência e ondas por ponto e por campo',w:1100,height:790,image:waves(r)},
    {id:'c_grupos',title:'Grupos de padrões',w:1100,height:560,image:groupsGraphic(n)},
  ];
  const out:V2Chart[]=[];
  // Sequencial: protege memória e CPU da função serverless.
  for(const item of items){
    const png=await encode(item.image,item.w,item.height);
    out.push({id:item.id,title:item.title,png,width:item.w,height:item.height});
  }
  return out;
}
