/* Contrato editorial estático do Relatório Lifenergy V2 — sem API, banco ou arquivos pessoais. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const load=(f)=>fs.readFileSync(path.join(root,f),'utf8');
const doc=load('services/reports/lifenergyV2Editorial.ts');
const charts=load('services/reports/lifenergyV2Charts.tsx');
const narrative=load('services/reports/lifenergyV2Narrative.ts');
const route=load('app/api/reports/lifenergy-v2/[responseId]/route.ts');
const sections=[
 '1. Como ler o relatório','2. Registro de dados','3. Síntese dos padrões',
 '4. Resultado do modelo matemático','5. Frequência vibratória dos pontos',
 '6. Grupos de padrões','7. Vínculos, heranças e lealdades',
 '8. Forças, pontos de atenção e trilha','9. Síntese','10. Perfil e sugestões de melhoria'
];
for(const heading of sections)assert.ok(doc.includes(heading),'Seção ausente: '+heading);
for(const id of ['c_slope','c_circulos','c_sankey','c_barras','c_ondas','c_grupos']){
 assert.ok(charts.includes("id:'"+id+"'"),'Figura não construída: '+id);
 assert.ok(doc.includes("chart('"+id+"')"),'Figura não inserida no DOCX: '+id);
}
assert.ok(doc.includes("getOrganizationLogoMedia"),'Logomarca corporativa');
assert.ok(doc.includes('applicatorSignatureBlock'),'Campo de assinatura e data do aplicador');
assert.ok(doc.includes('data.response.applicator_name||data.journey.applicator_name'),'Aplicador obtido do registro');
assert.ok(doc.includes("LIFENERGY_FRACTAL_MATRIX"),'Atividades da matriz');
assert.ok(doc.includes("V2_COMPETENCIES"),'Dicionário de competências');
assert.ok(route.includes('loadLifenergyV1ReportData'),'Autenticação/organização existente');
assert.ok(route.includes("SANDBOX_HOST"),'Somente banco Sandbox');
assert.ok(route.includes('renderLifenergyV2Charts'),'Gráficos integrados à rota');
assert.ok(route.includes('generateLifenergyV2Narrative'),'Interpretação integrada');
assert.ok(narrative.includes("PROIBIDO criar, estimar"),'Proibição de números fabricados pela IA');
assert.ok(doc.includes("Math.round(n*100)"),'Exibir percentuais inteiros no DOCX');
assert.ok(doc.includes("String(Math.round(n))"),'Exibir tempos inteiros no DOCX');
assert.ok(charts.includes("Math.round(n*100)"),'Exibir percentuais inteiros nos gráficos');
assert.ok(charts.includes('Largura das faixas'),'Sankey fiel à proporcionalidade');
assert.ok(charts.includes('Índice de frequência (f × 100)'),'Eixo inteiro da frequência');
assert.ok(charts.includes('Onde cada ponto vibra'),'Painel cartesiano com grade');
assert.ok(charts.includes('pointList.filter'),'Pontos revelados determinísticos');
assert.ok(route.includes('hasCalibrationAdjustment'),'Informar correção contextual sem alterar banco');
console.log('V2 MODELO 4 V4: 10 seções, 6 gráficos, competências, trilha, autenticação e contrato OK.');
