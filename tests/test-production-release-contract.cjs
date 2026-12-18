const assert=require('node:assert/strict');const fs=require('node:fs');
const a=fs.readFileSync('app/api/reports/lifenergy-a3/[responseId]/route.ts','utf8');
const v=fs.readFileSync('app/api/reports/lifenergy-v2/[responseId]/route.ts','utf8');
for(const [name,source]of [['A3',a],['V2',v]]){
 assert(source.includes("const PRODUCTION_HOST"),name+' production host absent');
 assert(source.includes('sgcycwtdrxutghdnmyle.supabase.co'),name+' production DB not enabled');
 assert(source.includes('[SANDBOX_HOST,PRODUCTION_HOST].includes(supabaseHost)'),name+' host gate invalid');
 assert(source.includes('loadLifenergyV1ReportData(responseId)'),name+' auth/tenant lookup missing');
}
const ui=fs.readFileSync('app/painel/relatorio-relacional/page.tsx','utf8');
assert(ui.includes('Gerar Relatório Lifenergy')&&ui.includes('Gerar Relatório Executivo Lifenergy'));
assert(!ui.includes('Gerar relatório"'));
const pkg=require('../package.json');assert.equal(pkg.version,'1.5.27');
console.log('Produção 1.5.26: hosts, autenticação, interface e versão OK.');
