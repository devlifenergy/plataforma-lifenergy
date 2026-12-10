/** Calibração semântica do Lifenergy V2: catálogo de 18 pontos, elaborado a partir da metodologia e 29 casos históricos. Sem PII, respostas históricas ou chamadas de rede. Não altera o motor matemático V1. */
export const LIFENERGY_V2_CODEBOOK_VERSION = 'lifenergy_v2_codebook_cal29_v1' as const;
export const LIFENERGY_V2_POINT_RULES = [
  {
    "id": "v1_p4",
    "nome": "Financeiro",
    "nucleo": "Dinheiro, dívidas, investimentos, poupança, patrimônio, segurança material e planejamento de recursos.",
    "distinguir": "Diferenciar de carreira/realização profissional; viagem, moradia e experiências podem ser Processos de vida quando não houver foco nos recursos."
  },
  {
    "id": "v1_p5",
    "nome": "Profissional",
    "nucleo": "Trabalho, carreira, negócio, resultados, desempenho profissional e realização pelo trabalho.",
    "distinguir": "Diferenciar recursos financeiros de Financeiro e aprendizado do ponto Intelectual; vínculos de trabalho podem apontar Parceiros/Subordinados."
  },
  {
    "id": "v1_p6",
    "nome": "Intelectual",
    "nucleo": "Conhecimento, estudo, pensamento crítico, aprendizagem, estratégia, análise, criatividade e resolução de problemas.",
    "distinguir": "Resultado do trabalho pode ser Profissional; estudo como experiência de vida pode ter Processos de vida secundário."
  },
  {
    "id": "v1_p1",
    "nome": "Físico",
    "nucleo": "Corpo, saúde, movimento, esporte, aparência, energia corporal, bem-estar físico e autonomia.",
    "distinguir": "Lazer sem foco corporal é Processos de vida; esporte entre amigos pode combinar Físico e Amigos se ambos os núcleos forem expressos."
  },
  {
    "id": "v1_p3",
    "nome": "Sentimento",
    "nucleo": "Emoções, alegria, tristeza, saudade, afetos, sensibilidade e experiências emocionais.",
    "distinguir": "A tristeza durante um velório pode ter Sentimento principal sem obrigatoriedade de Finitude secundário."
  },
  {
    "id": "v1_p2",
    "nome": "Espiritual",
    "nucleo": "Fé, crença, transcendência, Deus, experiência subjetiva do sagrado e propósito transcendente.",
    "distinguir": "Igreja como organização ou ritual pode ser Institucional; valores morais podem ser Princípios éticos."
  },
  {
    "id": "v2_p1",
    "nome": "Pais",
    "nucleo": "Vínculo específico com pai, mãe e cuidadores parentais; origem e cuidado na relação parental.",
    "distinguir": "Familia em conjunto é Familiar; a simples menção incidental a um dos pais não basta para codificar Pais."
  },
  {
    "id": "v2_p6",
    "nome": "Parceiros",
    "nucleo": "Colaboração entre pares, alianças, sócios e parcerias profissionais com confiança e acordos.",
    "distinguir": "Parceiro romântico é Cônjuges; equipe sob liderança é Subordinados; amizade particular é Amigos."
  },
  {
    "id": "v2_p5",
    "nome": "Subordinados",
    "nucleo": "Pessoas sob liderança, funcionários, equipe liderada, chefia, orientação e desenvolvimento de colaboradores.",
    "distinguir": "Diferenciar colaboração horizontal (Parceiros) de liderança de equipe; organização em si é Institucional."
  },
  {
    "id": "v2_p4",
    "nome": "Amigos",
    "nucleo": "Amizades específicas, companheirismo entre amigos, convivência, confidência e confiança entre pares escolhidos.",
    "distinguir": "Amigos de infância, colegas tratados como amigos e convívio particular não são Social genérico; distinguir atividade do motivo de encontro."
  },
  {
    "id": "v2_p2",
    "nome": "Cônjuges",
    "nucleo": "Cônjuge, casamento, relacionamento amoroso de casal e partilha entre parceiros afetivos.",
    "distinguir": "Parceiro de negócio é Parceiros; família extensa é Familiar."
  },
  {
    "id": "v2_p3",
    "nome": "Filhos",
    "nucleo": "Filhos, maternidade, paternidade, vínculo parental descendente e cuidado dos filhos.",
    "distinguir": "Diferenciar Pais, Familiar e crianças em geral."
  },
  {
    "id": "v3_p1",
    "nome": "Familiar",
    "nucleo": "Família como sistema, rede de parentes, apoio familiar coletivo, história e herança familiar.",
    "distinguir": "Se o foco é pai/mãe usar Pais; se filho específico usar Filhos; apoio social a família enlutada pode ter Social principal e Familiar secundário."
  },
  {
    "id": "v3_p3",
    "nome": "Institucional",
    "nucleo": "Instituições, empresas, escolas, igrejas como organizações, normas, contratos e pertencimento institucional.",
    "distinguir": "Fé subjetiva é Espiritual, justiça moral é Princípios éticos e amigos são Amigos."
  },
  {
    "id": "v3_p4",
    "nome": "Processos de vida",
    "nucleo": "Modos de conduzir a vida, viagens, experiências, lazer, rotina, moradia, organização, projetos e desfrute.",
    "distinguir": "Se o motivo explícito é estar com amigos, Amigos pode ser principal; atividade esportiva corporal pode ser Físico; jogo on-line entre amigos não implica Social."
  },
  {
    "id": "v3_p2",
    "nome": "Social",
    "nucleo": "Sociedade, comunidade, pessoas em geral, coletividade ampla, percepção pública, apoio social e solidariedade.",
    "distinguir": "Diferenciar de amizades identificadas (Amigos), família (Familiar) e pessoas específicas próximas."
  },
  {
    "id": "v3_p5",
    "nome": "Princípios éticos",
    "nucleo": "Valores morais, justiça, verdade, sinceridade, honestidade, integridade e coerência de conduta.",
    "distinguir": "Regras formais organizacionais podem ser Institucional; crença religiosa pode ser Espiritual."
  },
  {
    "id": "v3_p6",
    "nome": "Finitude",
    "nucleo": "Morte, perda, luto como experiência da finitude, passagem do tempo, memória, ausência e legado.",
    "distinguir": "Emoção da perda pode ser Sentimento principal; pessoas enlutadas e apoio coletivo podem ser Social; não usar Finitude só porque o fractal se passa em velório."
  }
] as const;
export const LIFENERGY_V2_DISAMBIGUATION = [
  "Ler RESPOSTA e JUSTIFICATIVA em conjunto; o enunciado da atividade dá contexto, mas não determina o código.",
  "Classificar o NÚCLEO DE SENTIDO comunicado pela pessoa, não a palavra mais repetida.",
  "Priorizar vínculos concretos específicos antes de categorias gerais: Amigos ≠ Social; Pais/Filhos ≠ Familiar genérico.",
  "Em atividade partilhada, diferenciar o foco no esporte/corpo do foco na amizade; reconhecer ambos somente quando o texto sustenta dois núcleos.",
  "Viagens e lazer podem ser Processos de vida sem implicar Financeiro; recursos só quando forem foco explícito.",
  "Na finitude, distinguir morte/luto, sentimento, memória familiar e apoio social; o contexto do velório não atribui automaticamente Finitude.",
  "Um secundário exige outro núcleo relevante e explícito; mera menção contextual não basta. Não force nem descarte secundário.",
  "Não buscar reproduzir proporções históricas. Os 29 casos são referência para padrões de distinção, não metas numéricas.",
  "Hierarquia 3/2/1 não define o código; o motor matemático usa a hierarquia depois da codificação.",
  "Não inferir saúde mental, causalidades psicológicas, dados biográficos, motivação não descrita ou informação externa.",
  "Quando faltarem evidências ou houver ambiguidade incontornável, retornar outcome uncertain conforme schema.",
  "Manter critérios consistentes entre os três fractais sem priorizar o nome da carta como resposta."
] as const;
export function buildV2CodingGuidance() {
  return { version:LIFENERGY_V2_CODEBOOK_VERSION, metodologia:'Três vórtices, 18 pontos. Codificar núcleo principal e segundo núcleo somente quando sustentado.', catalogo:LIFENERGY_V2_POINT_RULES, criterios:LIFENERGY_V2_DISAMBIGUATION };
}
