# Lifenergy Digital — Modelo Matemático V2 — Etapa 2A

**Objetivo:** auditoria conservadora da qualidade dos tempos reais antes do cálculo integral do V2. O pacote não modifica a captura de tempo, API, interface, modelo V1, gerador de relatórios, Supabase ou Vercel.

## Instalação (Windows / PowerShell 5.1)

Extraia esta pasta em `C:\Projetos\lifenergyproject\_patch_etapa2a`.

Na pasta do projeto, execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\_patch_etapa2a\01_INSTALAR_ETAPA2A_SANDBOX.ps1
```

O instalador verifica o projeto, a branch, o commit de referência e a ausência dos arquivos de destino. Ele **não executa commit nem push**.

Depois, teste com um único comando:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\_patch_etapa2a\02_TESTAR_ETAPA2A_SANDBOX.ps1
```

O arquivo SQL `banco/queries/MATH_V2_ETAPA2A_AUDITORIA_SANDBOX.sql` é somente leitura. Nenhuma migração é necessária.

## Critérios

- 1 a 3 fractais, posições sem duplicidade e identificadores coerentes.
- Hierarquias 1, 2 e 3, sem repetição.
- Nove durações positivas e capturadas pelo navegador (`focus_elapsed_v1`) para uma aplicação de 3 fractais.
- Metadados completos de entrada, horários e interrupções.
- Tempos ausentes, inválidos ou sinalizados como interrompidos **bloqueiam** o cálculo (não há imputação automática).
- A referência temporal é a mediana dos tempos validados, em segundos.
- O auditor **não infere** pontos principais ou secundários dos textos das respostas. A ausência de codificação aprovada bloqueia o cálculo integral V2.

## Limitações explícitas

Uma indicação `interrupted: false` significa apenas que a instrumentação não sinalizou interrupção; não prova que não existiram pausas. Tempos de foco de campo não são tempos efetivos de digitação nem medição de latência entre teclas. O auditor checa a coerência sintática de códigos de fractais, **não** sua pertinência ao catálogo canônico — isso será integrado por `matrixAdapter.ts` na Etapa 2B.

## Registros reais já conferidos, sem PII

Aplicação de homologação publicada em 08/12/2026 (EST), com durações em ms:
- Fractal 1: 9726, 14288, 11867
- Fractal 2: 13965, 9334, 67276
- Fractal 3: 59956, 16528, 14136

Mediana de nove durações: **14,136 s**. A auditoria não produz indicadores comportamentais sem codificação metodológica aprovada.
