/* Teste offline: rótulos do gráfico 4 sempre visíveis, mesmo com barras curtas. */
const assert=require('node:assert/strict');
const {buildLifenergyV2BarsGraphic}=require('../.build/editorial-check/services/reports/lifenergyV2Charts.js');

const aggregates={
  vortex:{
    consigo:{totalPct:.32,measuredPct:.12},
    outro:{totalPct:.29,measuredPct:.06},
    todo:{totalPct:.39,measuredPct:.15},
  },
  vertex:{
    '3':{totalPct:.37,measuredPct:.01},
    '6':{totalPct:.38,measuredPct:0},
    '9':{totalPct:.25,measuredPct:.09},
  }
};

const diagram=buildLifenergyV2BarsGraphic({aggregates});
const labels=[];
function walk(node){
  if(Array.isArray(node))return node.forEach(walk);
  if(!node||typeof node!=='object')return;
  if(node.type==='text')labels.push({
    text:String(node.props.children??''),
    x:Number(node.props.x),y:Number(node.props.y),
    color:String(node.props.fill??''),
  });
  walk(node.props?.children);
}
walk(diagram);
const values=labels.map(x=>x.text);
for(const expected of [
  'Consigo','Outro','Todo',
  'Vértice 3 · Expansão','Vértice 6 · Convergência','Vértice 9 · Integração',
  'M 0%','M 1%','M 6%','M 12%','M 15%','M 9%',
  'E 32%','E 29%','E 39%','E 37%','E 38%','E 25%'
]) assert.ok(values.includes(expected),'Valor invisível: '+expected);

assert.equal(labels.filter(x=>/^M \d+%$/.test(x.text)).length,6,'Todos os seis valores M');
assert.equal(labels.filter(x=>/^E \d+%$/.test(x.text)).length,6,'Todos os seis valores E');
for(const l of labels){
  assert.ok(l.x>=0&&l.x<=1100,'Rótulo fora da largura: '+l.text);
  assert.ok(l.y>=0&&l.y<=475,'Rótulo fora da altura: '+l.text);
}
for(const l of labels.filter(x=>/^M \d+%$/.test(x.text))){
  assert.ok([389,924].includes(l.x),'Valor M deve ficar fora da barra, em coluna fixa: '+l.text);
}
assert.ok(labels.some(x=>x.text==='Vértice 6 · Convergência'));
console.log('V2 BARRAS OK: 6 valores E e 6 valores M sempre exibidos; 0%, 1%, 6% e Vértice 6 legíveis.');
