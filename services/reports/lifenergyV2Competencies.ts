/** Competências transcritas do dicionário oficial fornecido no JSON V4. */
export const V2_COMPETENCIES: Record<string,{competencia:string;competencia_hoje:string;competencia_proxima_entrega:string}> = {
  "v1_p4": {
    "competencia": "Gestão de recursos",
    "competencia_hoje": "Planeja e protege recursos para sustentar decisões.",
    "competencia_proxima_entrega": "Usar o planejamento para abrir possibilidades, e não apenas para proteger."
  },
  "v1_p5": {
    "competencia": "Orientação para entregas e resultados",
    "competencia_hoje": "Assume responsabilidade e conclui o que inicia.",
    "competencia_proxima_entrega": "Entregar por meio de outras pessoas e ampliar o alcance das próprias entregas."
  },
  "v1_p6": {
    "competencia": "Aprendizagem contínua e pensamento analítico",
    "competencia_hoje": "Aprende com rapidez e usa o raciocínio para resolver problemas.",
    "competencia_proxima_entrega": "Transformar o próprio conhecimento em aprendizado para outras pessoas."
  },
  "v1_p1": {
    "competencia": "Gestão da própria energia",
    "competencia_hoje": "Reconhece os limites do corpo e cuida da vitalidade.",
    "competencia_proxima_entrega": "Usar o cuidado com a energia como base para sustentar desafios mais longos."
  },
  "v1_p3": {
    "competencia": "Inteligência emocional",
    "competencia_hoje": "Reconhece as próprias emoções e as utiliza como informação.",
    "competencia_proxima_entrega": "Regular as emoções em situações de pressão e acolher as emoções de outras pessoas."
  },
  "v1_p2": {
    "competencia": "Sentido e propósito",
    "competencia_hoje": "Age a partir de valores e de um sentido maior.",
    "competencia_proxima_entrega": "Traduzir o propósito em direção compartilhada com outras pessoas."
  },
  "v2_p1": {
    "competencia": "Responsabilidade e cuidado",
    "competencia_hoje": "Assume compromissos com quem depende de cuidado.",
    "competencia_proxima_entrega": "Equilibrar o cuidado com os outros e o cuidado com o próprio projeto de vida."
  },
  "v2_p6": {
    "competencia": "Colaboração e construção de parcerias",
    "competencia_hoje": "Trabalha bem em rede e valoriza quem constrói junto.",
    "competencia_proxima_entrega": "Liderar parcerias e alinhar interesses diferentes em torno de um objetivo comum."
  },
  "v2_p5": {
    "competencia": "Liderança e desenvolvimento de pessoas",
    "competencia_hoje": "Mobiliza uma equipe em torno de objetivos.",
    "competencia_proxima_entrega": "Formar sucessores e distribuir a liderança."
  },
  "v2_p4": {
    "competencia": "Relacionamento interpessoal",
    "competencia_hoje": "Constrói confiança e é referência para outras pessoas.",
    "competencia_proxima_entrega": "Usar a confiança construída para mediar conflitos e aproximar pessoas."
  },
  "v2_p2": {
    "competencia": "Cooperação nos vínculos próximos",
    "competencia_hoje": "Divide decisões e cuida da relação.",
    "competencia_proxima_entrega": "Negociar diferenças preservando o vínculo."
  },
  "v2_p3": {
    "competencia": "Desenvolvimento de outras pessoas",
    "competencia_hoje": "Cuida, orienta e acompanha o crescimento de quem está sob responsabilidade direta.",
    "competencia_proxima_entrega": "Desenvolver a autonomia dos outros, e não apenas protegê-los."
  },
  "v3_p1": {
    "competencia": "Pertencimento e valores de base",
    "competencia_hoje": "Age a partir de valores sólidos e de compromisso com o grupo.",
    "competencia_proxima_entrega": "Levar o senso de pertencimento para os grupos de trabalho e de convivência."
  },
  "v3_p3": {
    "competencia": "Comprometimento com a organização",
    "competencia_hoje": "Compreende e respeita a lógica das instituições.",
    "competencia_proxima_entrega": "Contribuir para que as instituições mudem e melhorem."
  },
  "v3_p4": {
    "competencia": "Planejamento e organização da vida",
    "competencia_hoje": "Organiza a rotina e cria condições para viver bem.",
    "competencia_proxima_entrega": "Planejar ciclos de vida mais longos, com espaço para pausa e renovação."
  },
  "v3_p2": {
    "competencia": "Visão sistêmica e responsabilidade social",
    "competencia_hoje": "Percebe o impacto das ações nas pessoas e na sociedade.",
    "competencia_proxima_entrega": "Transformar a sensibilidade social em projetos com resultado concreto."
  },
  "v3_p5": {
    "competencia": "Integridade e ética",
    "competencia_hoje": "Age com coerência entre o que diz e o que faz.",
    "competencia_proxima_entrega": "Ser referência de conduta e apoiar outras pessoas em decisões éticas."
  },
  "v3_p6": {
    "competencia": "Visão de longo prazo e sucessão",
    "competencia_hoje": "Considera o futuro e o legado das próprias escolhas.",
    "competencia_proxima_entrega": "Preparar a continuidade: o que e quem dará seguimento ao que foi construído."
  }
};


// Metas de entrada dos pontos não citados: correspondem à trilha do
// Relatório A23, versão B com tempos reais, páginas 11 e 12.
// Não substituem a "próxima entrega" de uma competência já demonstrada.
export const V2_ENTRY_DEVELOPMENT_GOALS:Record<string,string>={
  v2_p6:'Trabalhar em rede e valorizar quem constrói junto.',
  v1_p6:'Aprender com rapidez e usar o raciocínio para resolver problemas novos.',
  v3_p3:'Compreender a lógica das instituições e contribuir para que melhorem.',
};
