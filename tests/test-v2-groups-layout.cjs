/* Integridade visual do gráfico G1-G3: textos inteiros, sem sobreposição vertical. */
const assert=require('node:assert/strict');
const {buildLifenergyV2GroupsGraphic}=require('../.build/editorial-check/services/reports/lifenergyV2Charts.js');

const groups=[
 {title:'Prosperidade a serviço da família',
  points:['Financeiro','Familiar','Pais'],
  shortText:'O investimento protege escolhas e a prosperidade sustenta o cuidado com a família de origem.',
  force:'Prosperidade orientada para objetivos e cuidado familiar em decisões concretas.',
  attention:'Observar quando a necessidade de segurança limita a experimentação profissional.'},
 {title:'Realização pela experiência',
  points:['Profissional','Processos de vida'],
  shortText:'Novos negócios, viagens e experiências promovem aprendizagem pela prática e novos repertórios.',
  force:'Iniciativa e abertura à experimentação com responsabilidade no cotidiano.',
  attention:'Atribuir peso às oportunidades de aprendizagem sem perder clareza dos objetivos.'},
 {title:'Corpo, afeto e conexões',
  points:['Físico','Sentimento','Social'],
  shortText:'Treinos, contato físico e relações verdadeiras apoiam o equilíbrio e a convivência.',
  force:'Autocuidado e vínculos autênticos favorecem presença e equilíbrio nos relacionamentos.',
  attention:'Investigar fontes de pressão que tornam a descompressão corporal necessária.'}
].map(g=>({...g,analysis:'Análise de referência.',force:g.force,attention:g.attention}));
const revealed=new Set(groups.flatMap(g=>g.points));
const points=['Financeiro','Familiar','Pais','Profissional','Processos de vida','Físico','Sentimento','Social']
  .map(name=>({name,revealed:revealed.has(name)?1:0}));
const graphic=buildLifenergyV2GroupsGraphic({groups},{points},[]);
const texts=[];
function walk(node){
 if(Array.isArray(node)){node.forEach(walk);return;}
 if(!node||typeof node!=='object')return;
 if(node.type==='text')texts.push({
   text:String(node.props.children),x:Number(node.props.x),y:Number(node.props.y)
 });
 walk(node.props?.children);
}
walk(graphic);
assert.ok(!texts.some(x=>x.text.includes('…')),'Não truncar frases nos três cartões');
const tops=[89,89,443],lefts=[26,564,26];
for(let i=0;i<groups.length;i++){
 const g=groups[i],x=lefts[i],y=tops[i];
 const own=texts.filter(t=>t.x>=x+10&&t.x<=x+510&&t.y>=y&&t.y<=y+344);
 assert.ok(own.length>6,'Cartão G'+(i+1)+' incompleto');
 for(const t of own)assert.ok(t.y<=y+332,'Texto ultrapassou área segura do cartão G'+(i+1));
 for(const [value,start,end] of [
  [g.shortText,y+176,y+227],['Força: '+g.force,y+246,y+280],
  ['Atenção: '+g.attention,y+298,y+332]
 ]){
  const words=own.filter(t=>t.y>=start&&t.y<=end).map(t=>t.text).join(' ').replace(/\s+/g,' ').trim();
  assert.equal(words,value,'Texto integral na faixa do cartão G'+(i+1)+': '+value.slice(0,20));
 }
}
console.log('GRUPOS G1-G3: frases completas, faixas independentes e nenhuma elipse.');
