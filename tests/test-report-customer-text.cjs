/* Regressão: nomes de geração e documentos não revelam versões internas aos usuários. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const sources=[
 'app/painel/relatorio-relacional/page.tsx',
 'app/api/reports/lifenergy-v2/[responseId]/route.ts',
 'app/api/reports/lifenergy-a3/[responseId]/route.ts',
 'services/reports/lifenergyV2Editorial.ts',
 'services/reports/lifenergyA3Canonical.ts',
 'services/reports/lifenergyV1Docx.ts'
];
const read=p=>fs.readFileSync(p,'utf8');
const page=read(sources[0]);
assert.match(page,/Gerar Relatório Lifenergy/);
assert.match(page,/Gerar Relatório Executivo Lifenergy/);
assert.match(page,/Relatório Lifenergy disponível para geração/);
assert(!/Novo relatório|Relatório Lifenergy V2|novo relatório/i.test(page));
const v2Route=read(sources[1]),a3Route=read(sources[2]);
const textMessages=s=>[...s.matchAll(/fail\('([^']*)'/g)].map(m=>m[1]).join(' ');
assert(!/\bV[12]\b/.test(textMessages(v2Route)+textMessages(a3Route)),'Rotas revelam codinomes em mensagens');
const a3=read(sources[4]),editorial=read(sources[3]),fn=read(sources[5]);
assert(!/Fonte: Relatório Lifenergy V2|Percentuais do modelo V2/.test(a3));
assert(!/Modelo Matemático Lifenergy V2|<dc:title>Relatório Lifenergy V2/.test(editorial));
assert(!/Relatorio_Lifenergy_V2_\$\{fileSafe/.test(fn));
const pkg=require('../package.json'),lock=require('../package-lock.json');
assert.equal(pkg.version,lock.version);
assert.equal(pkg.version,lock.packages[''].version);
console.log('Relatórios: nenhum texto de lançamento ou versão interna nos rótulos, erros e documentos canônicos.');
