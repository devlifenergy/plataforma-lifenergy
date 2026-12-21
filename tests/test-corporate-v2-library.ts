import { strict as assert } from "node:assert";
import { extractCorporateV2LibraryOptions as extract } from "../services/pdi/corporateV2Library";

const documents = [
  { id: "strategy", category: "strategy_priorities" as const, content_text: "2. Pontos principais\n- Diferenciação: posicionamento como consultoria que integra pesquisa de clima, cultura e recrutamento, em contraste com concorrentes que atuam de forma isolada." },
  { id: "culture", category: "culture_values" as const, content_text: "1. Finalidade do documento\nDefinir a cultura organizacional da Empresa Exemplo Consultoria em Gestão de Pessoas, incluindo propósito e valores.\n\n2. Pontos principais\n- Visão: ser referência em consultoria de pessoas para empresas de médio porte." },
  { id: "jobs", category: "jobs_roles" as const, content_text: "Cargos e reporte:\n- Analista de Pesquisa → reporta ao gestor\n- Diretor(a) Executivo(a) → reporta ao conselho\nÁreas de entrega: Clima e Cultura; Diretoria." },
];
const result = extract(documents);
assert.equal(result.segment, "Consultoria em Gestão de Pessoas");
assert.deepEqual(result.segmentSourceDocumentIds, ["strategy", "culture"]);
assert.deepEqual(result.jobTitles, ["Analista de Pesquisa", "Diretor(a) Executivo(a)"]);
assert.deepEqual(result.departments, ["Clima e Cultura", "Diretoria"]);
assert.equal(extract([{ id: "s", category: "strategy_priorities", content_text: "Segmento de atuação: Indústria automotiva" }]).segment, "Indústria automotiva");
assert.equal(extract([{ id: "s", category: "strategy_priorities", content_text: "Segmento de atuação: Indústria automotiva\nSegmento de atuação: Varejo" }]).segment, null);
assert.equal(extract([{ id: "s", category: "strategy_priorities", content_text: "Aumentar vendas" }]).segment, null);
assert.equal(extract([documents[1]]).segment, null);
assert.equal(extract([{ id: "s", category: "strategy_priorities", content_text: "Posicionamento como fabricante de equipamentos médicos." }]).segment, "Fabricante de equipamentos médicos");
console.log("Testes de extração da Biblioteca Corporativa V2 aprovados.");
