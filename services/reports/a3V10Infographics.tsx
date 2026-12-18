/**
 * Infográficos do A3 V10 homologado.
 * Os três fundos preservam as formas, hierarquia, cores, setas e ciclo originais.
 * As áreas com informações pessoais da prova editorial foram removidas; os novos
 * textos e números são sobrepostos a partir do V2 previamente arquivado.
 */
import { ImageResponse } from 'next/og';
import { createElement as h } from 'react';
import { A3_V10_BG_1 } from './assets/a3V10Bg1';
import { A3_V10_BG_2 } from './assets/a3V10Bg2';
import { A3_V10_BG_3 } from './assets/a3V10Bg3';
import type { V2EditorialNarrative } from './lifenergyV2Narrative';
import type { calculateLifenergyV2 } from '../mathV2/core';

type Calc=ReturnType<typeof calculateLifenergyV2>;
type Chart={name:'image1.png'|'image2.png'|'image3.png';bytes:Buffer};
const colors={ink:'#173A40',gray:'#627980',teal:'#07848D',consigo:'#0AABB0',
 orange:'#E08B36',lilac:'#9474C2'};
const light={consigo:'#AAE1E0',outro:'#FBD5A6',todo:'#DACEEF'};
const bg=(b64:string,w:number,ht:number)=>h('img',{
  src:'data:image/png;base64,'+b64,
  alt:'Estrutura visual do modelo Lifenergy A3',
  style:{position:'absolute',top:0,left:0,width:w,height:ht}
});
const percent=(value:unknown)=>{
  const v=Number(value);
  return Number.isFinite(v)?Math.round(v*100)+'%':'—';
};
const cutoff=(value:unknown,n:number)=>{
 const s=String(value??'').replace(/\s+/g,' ').trim();
 if(s.length<=n)return s;
 return s.slice(0,n-1).replace(/\s+\S*$/,'')+'…';
};
function txt(value:unknown,x:number,y:number,w:number,ht:number,font=25,
  color=colors.ink,weight=400,extra:Record<string,unknown>={}){
 return h('div',{style:{position:'absolute',display:'flex',alignItems:'flex-start',
  overflow:'hidden',top:y,left:x,width:w,height:ht,fontFamily:'Arial, sans-serif',
  fontSize:font,fontWeight:weight,color,lineHeight:1.2,whiteSpace:'normal',
  wordBreak:'normal',...extra}},String(value??''));
}
function block(x:number,y:number,w:number,ht:number,color:string,radius=22){
 return h('div',{style:{position:'absolute',display:'flex',left:x,top:y,width:w,
   height:ht,backgroundColor:color,borderRadius:radius}});
}
async function render(b64:string,width:number,height:number,overlays:ReturnType<typeof h>[]):Promise<Buffer>{
 const root=h('div',{style:{display:'flex',position:'relative',width,height,backgroundColor:'#F4F8F8'}},
   bg(b64,width,height),...overlays);
 const png=Buffer.from(await new ImageResponse(root,{width,height}).arrayBuffer());
 if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.length<2500)
   throw new Error('Infográfico A3 homologado não renderizado corretamente.');
 return png;
}
async function composition(r:Calc):Promise<Buffer>{
 const overlays:ReturnType<typeof h>[]=[];
 overlays.push(txt('Energia total = revelada + projeção matemática por ressonância',46,73,1400,32,21,colors.gray));
 const v=[
  {k:'consigo' as const,color:colors.consigo,pale:light.consigo,y:137,ty:131},
  {k:'outro' as const,color:colors.orange,pale:light.outro,y:212,ty:207},
  {k:'todo' as const,color:colors.lilac,pale:light.todo,y:287,ty:282},
 ];
 const barX=484,barW=1033,barH=33;
 for(const item of v){
  const stats=r.aggregates.vortex[item.k];
  const total=Math.max(0,Math.min(1,Number(stats.totalPct)||0));
  const measured=Math.max(0,Math.min(total,Number(stats.measuredPct)||0));
  const max=0.5;
  const totalPx=barW*Math.min(total/max,1);
  const measuredPx=barW*Math.min(measured/max,1);
  overlays.push(block(barX,item.y,barW,barH,'#E5EEEE',17));
  overlays.push(block(barX,item.y,totalPx,barH,item.pale,17));
  if(measuredPx>0)overlays.push(block(barX,item.y,measuredPx,barH,item.color,17));
  overlays.push(txt(percent(total),1544,item.ty,102,49,36,colors.ink,700));
  overlays.push(txt(percent(measured)+' revelado',1662,item.ty+7,285,45,25,colors.gray));
 }
 const cards=[
  {label:'NITIDEZ',value:percent(r.clarityMean),y:112},
  {label:'ENERGIA REVELADA',value:percent(r.measuredFraction),y:181},
  {label:'TRANSFORMAÇÃO',value:percent(r.transformationMean),y:247},
 ];
 for(const x of cards){
  overlays.push(txt(x.value,1990,x.y,160,50,39,colors.teal,700));
  overlays.push(txt(x.label,2130,x.y+8,350,42,22,colors.gray,700));
 }
 overlays.push(txt('Tom intenso: revelada  |  Tom claro: projetada',47,344,515,31,20,colors.gray));
 const vs=v.map(x=>percent(r.aggregates.vortex[x.k].measuredPct));
 overlays.push(txt(vs.join(' + ')+' = '+percent(r.measuredFraction)+' de energia diretamente revelada',
   490,343,1400,34,21,colors.gray));
 return render(A3_V10_BG_1,2500,390,overlays);
}
async function groups(n:V2EditorialNarrative):Promise<Buffer>{
 const overlays:ReturnType<typeof h>[]=[];
 const ys=[102,229,355];
 for(let i=0;i<3;i++){
  const g=n.groups[i];if(!g)throw new Error('Grupo ausente no modelo V2 arquivado.');
  overlays.push(txt(cutoff(g.shortText,108),59,ys[i],675,92,29,colors.ink,400));
  overlays.push(txt(cutoff(g.force,100),896,ys[i],659,92,29,colors.ink,400));
  overlays.push(txt(cutoff(g.attention,93),1697,ys[i],730,92,29,colors.ink,700));
 }
 return render(A3_V10_BG_2,2500,510,overlays);
}
async function fourD(n:V2EditorialNarrative):Promise<Buffer>{
 const summarize=(v:string)=>{
  const clean=String(v||'').replace(/\s+/g,' ').trim();
  const sentence=clean.match(/^.{12,105}?[.!?](?:\s|$)/);
  return sentence?sentence[0].trim():cutoff(clean,100);
 };
 const texts=[
  summarize(n.patternsSummary||n.fieldsVertices),
  summarize(n.centralMovement||n.logicalSynthesis),
  summarize(n.improvements[0]||n.groups[2]?.attention||''),
  summarize(n.developmentDirection||n.growthPoint)
 ];
 const xs=[77,693,1306,1922];
 const headings=['ONDE ESTÁ','O QUE COMPREENDER','O QUE EXPERIMENTAR','ONDE PODE CHEGAR'];
 const headingColors=['#087B83','#417F92','#BF8B37','#0C9C9B'];
 const over:ReturnType<typeof h>[]=[];
 texts.forEach((t,i)=>{
   over.push(txt(headings[i],xs[i],239,516,31,23,headingColors[i],700));
   over.push(txt(t,xs[i],275,516,122,25,colors.ink));
 });
 return render(A3_V10_BG_3,2500,525,over);
}
/** Os cálculos permanecem exclusivos do motor homologado V2. Sem IA. */
export async function generateA3V10Infographics(r:Calc,n:V2EditorialNarrative):Promise<Chart[]>{
 const [one,two,three]=await Promise.all([composition(r),groups(n),fourD(n)]);
 return [{name:'image1.png',bytes:one},{name:'image2.png',bytes:two},
  {name:'image3.png',bytes:three}];
}