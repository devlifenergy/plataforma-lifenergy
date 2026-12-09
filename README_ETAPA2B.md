# Lifenergy Digital | Modelo Matemático V2 | Etapa 2B — Codificação supervisionada

**Escopo desta entrega:** módulo puro TypeScript que valida as codificações humanas, liga os registros instrumentais ao catálogo oficial dos 18 pontos/81 fractais, obtém `k/n` da matriz oficial e libera **somente cálculo experimental** quando as nove decisões (para 3 fractais) estiverem aprovadas. Não altera o Relatório Lifenergy V1, o PDI, a captura do formulário, o Supabase ou a interface de produção. Não existe rota HTTP nova.

## Instalação segura (Windows, PowerShell 5.1)

Extraia o ZIP em `C:\Projetos\lifenergyproject\_patch_etapa2b` (com os arquivos `01_INSTALAR_ETAPA2B_SANDBOX.ps1`, `services/...`, `tests/...` no interior).

No PowerShell **na pasta raiz do projeto**:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\_patch_etapa2b\01_INSTALAR_ETAPA2B_SANDBOX.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\_patch_etapa2b\02_TESTAR_ETAPA2B_SANDBOX.ps1
```

O instalador exige branch `feature/multiplos-fractais-prototipo`, projeto Vercel `lifenergy-sandbox`, commit de base `cc65393` e ausência dos cinco arquivos de destino; não substitui arquivos e não executa commit, push ou migração. Os arquivos de referência e os relatórios históricos **não são copiados para o pacote**.

## Fluxo técnico

1. Um módulo chamador autorizado carrega apenas os 1–3 fractais da **mesma avaliação** (controle de autorização e segregação por organização fica a cargo do chamador, não deste módulo).
2. `prepareReviewedCalculation(rows, decisions, sourceId)` chama `auditMeasuredTiming` da Etapa 2A.
3. Confere a matriz oficial (`auditFractalMatrix`) e cada código via `resolveAppliedFractal`, recuperando `k/n` sem inferir a partir da posição do fractal na aplicação.
4. Exige uma decisão revisada por resposta: `principal`, `secondary` (ou `null`), `rationale`, `confidence`, `codebookVersion: 'lifenergy_codebook_v1'`, `coderRef`, `reviewerRef` distinto, `reviewedAt` ISO UTC, `status: 'approved'`.
5. Na ausência de tempo válido, catálogo coerente ou aprovação, a entrada do cálculo permanece `null`, com erros estruturados. Nunca imputa tempos nem pontua automaticamente os textos.
6. `calculateReviewedExperimentalV2` chama o núcleo numérico *somente* para preparação integralmente válida e etiqueta o resultado `experimental_not_approved_for_reports`.

**Atenção:** aprovar artificialmente uma decisão no JSON não prova que a codificação está correta. A assinatura/revisão deve ser verificada por uma futura interface autenticada; o módulo é uma barreira estrutural, não uma certificação de identidade do revisor. Não persista decisões editáveis diretamente por usuários não autorizados e nunca confie em `status: 'approved'` vindo do navegador sem validação no servidor.

## Regressão com 29 relatórios-modelo

Conferimos a auditoria de 04/12/2026, o Manual Matemático de 03/12/2026 e as entradas parciais dos 29 casos. Incluímos **somente as 65 sequências de hierarquia**, distribuídas por 29 referências Axx (sem conteúdo de respostas, justificativas ou identificação pessoal), para testar a transformação e proteger contra regressões:

- 29 relatórios; 65 fractais; 195 respostas;
- transformação dos fractais: 23 em 0%, 18 em 33%, 14 em 67%, 10 em 100%;
- matriz do projeto: 18 pontos e 81 fractais.

**Limitação:** os 29 documentos não fornecem tempos reais individuais e não permitem recálculo independente de ritmo, frequência, sintonia, energia ou nitidez. Os rótulos principal/secundário históricos não constituem consenso aprovado de codificadores e não são usados como novos rótulos automáticos. A qualidade metodológica permanece sujeita à revisão humana e à calibração do motor.

## Casos de teste

O teste automatizado comprova bloqueios por decisões ausentes, duplicadas, não aprovadas, ausência de justificativa, confidence inválida, codebook incorreto, pontos inexistentes/repetidos, revisor igual ao codificador, data inválida, fractal fora do catálogo e tempo interrompido. Um teste positivo com **decisões 100% fictícias** verifica somente a transmissão correta ao motor V2, sem produzir avaliação válida de pessoa.

## Próxima atividade (fora desta entrega)

Desenvolver interface autenticada para codificadores e revisores, com armazenamento segregado por organização e registro de aprovação confiável no servidor. Só então processar as duas avaliações experimentais com decisões **efetivamente revisadas**. Nenhum resultado desta etapa deve alimentar o PDI/relatórios V1.
