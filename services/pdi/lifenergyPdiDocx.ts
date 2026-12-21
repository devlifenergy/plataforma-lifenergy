import type { LifenergyPdiData, LifenergyPdiGeneratedContent } from "./lifenergyPdiTypes";
import {
  LIFENERGY_PDI_ENGINE_VERSION,
  LIFENERGY_PDI_PROMPT_VERSION,
  LIFENERGY_PDI_TEMPLATE_VERSION,
} from "./lifenergyPdiTypes";

function cleanXmlText(value: unknown) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim();
}

function xml(value: unknown) {
  return cleanXmlText(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function normalizeParagraphText(value: unknown) {
  return cleanXmlText(value).replace(/\r\n|\r/g, "\n");
}

function formatDate(value: unknown) {
  const text = cleanXmlText(value);
  const match = text.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return text;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

function fileSafe(value: unknown) {
  const base = cleanXmlText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);

  return base || "Avaliado";
}

export function buildLifenergyPdiFileName(data: LifenergyPdiData) {
  const tipo = data.pdiType === "corporate" ? "Corporativo" : "Relacional";
  const cargo = data.pdiType === "corporate" && data.pdiContext?.current_job_title
    ? `_${fileSafe(data.pdiContext.current_job_title)}`
    : "";
  return `PDI_Lifenergy_${tipo}_${fileSafe(data.reportData.response.full_name)}${cargo}.docx`;
}

function run(text: unknown, options?: { bold?: boolean; italic?: boolean; color?: string; size?: number }) {
  const bold = options?.bold ? "<w:b/>" : "";
  const italic = options?.italic ? "<w:i/>" : "";
  const color = options?.color ? `<w:color w:val="${options.color}"/>` : "";
  const size = options?.size ? `<w:sz w:val="${options.size}"/>` : "";
  return `<w:r><w:rPr>${bold}${italic}${color}${size}</w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r>`;
}

function paragraph(
  text: unknown,
  options?: { style?: string; bold?: boolean; italic?: boolean; color?: string; size?: number; center?: boolean }
) {
  const parts: string[] = [];
  if (options?.style) parts.push(`<w:pStyle w:val="${options.style}"/>`);
  if (options?.center) parts.push('<w:jc w:val="center"/>');
  const paragraphProperties = parts.length > 0 ? `<w:pPr>${parts.join("")}</w:pPr>` : "";

  return `<w:p>${paragraphProperties}${run(text, {
    bold: options?.bold,
    italic: options?.italic,
    color: options?.color,
    size: options?.size,
  })}</w:p>`;
}

function fieldLine(label: string, value: unknown) {
  return paragraph(`${label}: ${cleanXmlText(value) || "-"}`);
}

function list(items: unknown[]) {
  return items.map((item) => paragraph(`• ${cleanXmlText(item)}`)).join("");
}

function paragraphs(text: unknown) {
  const normalized = normalizeParagraphText(text);
  if (!normalized) return paragraph("");

  return normalized
    .split(/\n{2,}|\n/)
    .map((part) => paragraph(part))
    .join("");
}

function heading1(text: unknown) {
  return paragraph(text, { style: "Heading1" });
}

function heading2(text: unknown) {
  return paragraph(text, { style: "Heading2" });
}

function tableCell(content: string, options?: { header?: boolean; width?: number }) {
  const shade = options?.header ? '<w:shd w:fill="F2F2F2"/>' : "";
  const width = options?.width ?? 2400;
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${shade}</w:tcPr>${content}</w:tc>`;
}

function table(rows: Array<Array<string>>, options?: { headerRows?: number; widths?: number[] }) {
  const headerRows = options?.headerRows ?? 1;
  const widths = options?.widths ?? [];
  const renderedRows = rows
    .map((row, rowIndex) => {
      const isHeader = rowIndex < headerRows;
      const renderedCells = row
        .map((cell, cellIndex) =>
          tableCell(paragraph(cell, { bold: isHeader }), {
            header: isHeader,
            width: widths[cellIndex],
          })
        )
        .join("");
      return `<w:tr>${renderedCells}</w:tr>`;
    })
    .join("");

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="0" w:type="auto"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="888888"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="888888"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="888888"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="888888"/>
        <w:insideH w:val="single" w:sz="6" w:space="0" w:color="888888"/>
        <w:insideV w:val="single" w:sz="6" w:space="0" w:color="888888"/>
      </w:tblBorders>
      <w:tblCellMar>
        <w:top w:w="80" w:type="dxa"/>
        <w:left w:w="80" w:type="dxa"/>
        <w:bottom w:w="80" w:type="dxa"/>
        <w:right w:w="80" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
    ${renderedRows}
  </w:tbl>`;
}


type OrganizationLogoMedia = {
  extension: "png" | "jpg";
  buffer: Buffer;
};

function getOrganizationLogoMedia(data: { organization?: { logo_mime_type?: string | null; logo_content_base64?: string | null } }) {
  const mime = cleanXmlText(data.organization?.logo_mime_type).toLowerCase();
  const rawBase64 = cleanXmlText(data.organization?.logo_content_base64).replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");

  if (!rawBase64) return null;
  if (mime !== "image/png" && mime !== "image/jpeg") return null;

  try {
    const buffer = Buffer.from(rawBase64, "base64");
    if (!buffer.length) return null;

    return {
      extension: mime === "image/png" ? "png" : "jpg",
      buffer,
    } satisfies OrganizationLogoMedia;
  } catch {
    return null;
  }
}

function logoDrawingXml(relId: string, logoSize: string | null | undefined) {
  const dimensions = logoSize === "small"
    ? { cx: 1100000, cy: 480000 }
    : logoSize === "large"
      ? { cx: 2100000, cy: 910000 }
      : { cx: 1500000, cy: 650000 };
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">
    <wp:extent cx="${dimensions.cx}" cy="${dimensions.cy}"/>
    <wp:effectExtent l="0" t="0" r="0" b="0"/>
    <wp:docPr id="1" name="Logomarca da empresa"/>
    <wp:cNvGraphicFramePr>
      <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
    </wp:cNvGraphicFramePr>
    <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
        <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:nvPicPr>
            <pic:cNvPr id="0" name="Logomarca da empresa"/>
            <pic:cNvPicPr/>
          </pic:nvPicPr>
          <pic:blipFill>
            <a:blip r:embed="${relId}"/>
            <a:stretch><a:fillRect/></a:stretch>
          </pic:blipFill>
          <pic:spPr>
            <a:xfrm><a:off x="0" y="0"/><a:ext cx="${dimensions.cx}" cy="${dimensions.cy}"/></a:xfrm>
            <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          </pic:spPr>
        </pic:pic>
      </a:graphicData>
    </a:graphic>
  </wp:inline></w:drawing></w:r>`;
}

function buildLogoHeaderXml(
  data: { organization?: { name?: string | null; logo_mime_type?: string | null; logo_content_base64?: string | null; logo_size?: string | null; logo_position?: string | null } },
  title: string,
  subtitle: string
) {
  const logoMedia = getOrganizationLogoMedia(data);
  const logoAlignment = data.organization?.logo_position === "left"
    ? "left"
    : data.organization?.logo_position === "right"
      ? "right"
      : "center";
  const logoXml = logoMedia
    ? `<w:p><w:pPr><w:jc w:val="${logoAlignment}"/></w:pPr>${logoDrawingXml("rIdLogo", data.organization?.logo_size)}</w:p>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  ${logoXml}
  <w:p>
    <w:pPr><w:jc w:val="center"/></w:pPr>
    <w:r><w:rPr><w:b/><w:color w:val="0F2D4A"/><w:sz w:val="18"/></w:rPr><w:t>${xml(title)}</w:t></w:r>
  </w:p>
  <w:p>
    <w:pPr><w:jc w:val="center"/></w:pPr>
    <w:r><w:rPr><w:color w:val="666666"/><w:sz w:val="16"/></w:rPr><w:t>${xml(subtitle)}</w:t></w:r>
  </w:p>
</w:hdr>`;
}

function buildHeaderRelsXml(logoMedia: OrganizationLogoMedia | null) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${
    logoMedia
      ? `<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/company_logo.${logoMedia.extension}"/>`
      : ""
  }
</Relationships>`;
}

const ATTRIBUTE_DESCRIPTIONS: Record<string, string> = {
  Socialização:
    "Atributo relacionado com as interações do Usuário com outros indivíduos, sejam familiares, amigos ou colegas de trabalho.",
  Reflexão:
    "Atributo relacionado com a reflexão interior do Usuário sobre as suas questões de vida e aspectos maiores do contexto no qual ele habita.",
  Lazer:
    "Atributo relacionado com a realização de atividades que promovem o prazer e a felicidade do Usuário, sejam elas ao ar livre ou em casa.",
  Propósito:
    "Atributo relacionado com a motivação pessoal e os objetivos do Usuário, ditando suas ambições, perspectivas de futuro e conquistas.",
  Sentimento:
    "Atributo relacionado com o equilíbrio emocional do Usuário e sua relação positiva com os aspectos sentimentais internos e externos.",
};


function pdiTypeLabel(data: LifenergyPdiData) {
  return data.pdiType === "corporate"
    ? "PDI de Desenvolvimento Corporativo"
    : "PDI de Desenvolvimento Relacional";
}

function contextBlock(data: LifenergyPdiData) {
  const context = data.pdiContext;
  const rows = [
    ["Tipo de PDI", pdiTypeLabel(data)],
    ["Tipo de pessoa", context?.person_type === "employee" ? "Empregado da empresa" : "Avaliado externo"],
    ["Cargo atual", context?.current_job_title || "-"],
    ["Área", context?.current_area || "-"],
    ["Gestor imediato", context?.manager_name || "-"],
    ["Contexto atual", context?.context_summary || "-"],
    ["Situação atual", context?.current_situation || "-"],
    ["Desafios atuais", context?.current_challenges || "-"],
    ["Prioridades de desenvolvimento", context?.development_priorities || "-"],
    ["Direcionamento de carreira/desenvolvimento", context?.career_direction || "-"],
  ];

  return table([["Campo", "Informação"], ...rows], { widths: [3200, 7200] });
}

function corporateDocumentsBlock(_data: LifenergyPdiData) {
  return "";
}


function corporateContextNote(data: LifenergyPdiData) {
  if (data.pdiType !== "corporate") return "";

  return paragraph(
    "Campos de cargo, área e gestor devem ser preenchidos com base na Descrição de Cargos e Funções e demais documentos da Biblioteca Corporativa, quando disponíveis.",
    { italic: true, color: "666666" }
  );
}

function actionPlanBlock(content: LifenergyPdiGeneratedContent) {
  return content.plano_acao_70_20_10
    .map((item, index) =>
      [
        heading2(`Competência ${index + 1} – ${item.competencia}`),
        table(
          [
            ["Dimensão", "Ação"],
            ["70% – Prática", item.acao_70_experiencia],
            ["20% – Social", item.acao_20_social],
            ["10% – Formal", item.acao_10_formal],
          ],
          { widths: [2100, 8200] }
        ),
        paragraph(
          `Frequência: ${cleanXmlText(item.frequencia) || "-"} · Responsável: ${
            cleanXmlText(item.responsavel) || "-"
          } · Recursos: ${cleanXmlText(item.recursos) || "-"}`
        ),
        paragraph(`Evidência de conclusão: ${cleanXmlText(item.evidencia_conclusao) || "-"}`),
      ].join("")
    )
    .join("");
}

function buildDocumentXml(data: LifenergyPdiData, content: LifenergyPdiGeneratedContent) {
  const reportData = data.reportData;
  const response = reportData.response;
  const applicationDate = formatDate(response.application_date);

  const attributeRows = [
    ["Atributo", "Avaliação", "Observações"],
    ...content.avaliacao_atributos.map((item) => [
      item.atributo,
      item.avaliacao,
      item.observacoes,
    ]),
  ];

  const competencyRows = [
    ["Competência", "Tipo", "Nível Atual", "Competência organizacional relacionada", "Estratégia de Desenvolvimento"],
    ...content.competencias_desenvolver.map((item) => [
      item.competencia,
      item.tipo,
      item.nivel_atual,
      item.competencia_organizacional_relacionada,
      item.estrategia_desenvolvimento,
    ]),
  ];

  const shortObjectiveRows = [
    ["Nº", "Objetivo", "Indicador SMART / Indicador de Sucesso", "Prazo", "Prioridade"],
    ...content.objetivos_curto_prazo.map((item) => [
      item.numero,
      item.objetivo,
      item.indicador_sucesso,
      item.prazo,
      item.prioridade,
    ]),
  ];

  const mediumObjectiveRows = [
    ["Nº", "Objetivo", "Indicador SMART / Indicador de Sucesso", "Prazo", "Prioridade"],
    ...content.objetivos_medio_prazo.map((item) => [
      item.numero,
      item.objetivo,
      item.indicador_sucesso,
      item.prazo,
      item.prioridade,
    ]),
  ];

  const longTermRows = [
    ["Foco", "Resultado Esperado", "Evidência de Evolução"],
    ...content.direcionamento_longo_prazo.map((item) => [
      item.foco,
      item.resultado_esperado,
      item.evidencia_evolucao,
    ]),
  ];

  const strengthsOpportunitiesRows = [
    ["Pontos Fortes Identificados", "Oportunidades de Melhoria"],
    ...Array.from({
      length: Math.max(content.pontos_fortes.length, content.oportunidades_melhoria.length, 3),
    }).map((_, index) => [
      content.pontos_fortes[index] || "-",
      content.oportunidades_melhoria[index] || "-",
    ]),
  ];


  const indicatorRows = [
    ["Indicador", "Critério SMART", "KPI comportamental", "Evidência", "Prazo"],
    ...content.indicadores_evidencias.map((item) => [
      item.indicador,
      item.criterio_smart,
      item.kpi_comportamental,
      item.evidencia,
      item.prazo,
    ]),
  ];

  const monitoringRows = [
    ["Reunião / Checkpoint", "Data Prevista", "Participantes", "Pauta Principal", "Observações"],
    ...content.cronograma_acompanhamento.map((item) => [
      item.checkpoint,
      item.data_prevista,
      item.participantes,
      item.pauta_principal,
      item.observacoes,
    ]),
  ];

  const signatureRows = [
    ["Função", "Nome Completo e Assinatura", "Data"],
    ["Avaliado", response.full_name, "___/___/______"],
    ["Aplicador", response.applicator_name || reportData.journey.applicator_name || "", "___/___/______"],
    ["Diretor / Responsável pela Área (quando aplicável)", "", "___/___/______"],
  ];

  const body = [
    paragraph(pdiTypeLabel(data).toUpperCase(), { style: "Title" }),
    paragraph(`Empresa: ${reportData.organization.name}`, { center: true, color: "666666", size: 20 }),

    heading1("SEÇÃO 1 – IDENTIFICAÇÃO DO COLABORADOR / AVALIADO"),
    fieldLine("Nome", response.full_name),
    fieldLine("CPF", response.cpf),
    fieldLine("E-mail", response.email),
    fieldLine("Data de nascimento", formatDate(response.birth_date)),
    fieldLine("Naturalidade", response.naturalidade),

    heading1("SEÇÃO 2 – CONTEXTO DO PDI"),
    contextBlock(data),
    corporateContextNote(data),
    corporateDocumentsBlock(data),

    heading1("SEÇÃO 3 – OBJETIVO CENTRAL DO PDI"),
    paragraphs(content.objetivo_central_pdi),
    heading2("3.1 – Objetivo de carreira / desenvolvimento profissional"),
    paragraphs(content.objetivo_carreira_desenvolvimento),

    heading1("SEÇÃO 4 – DIAGNÓSTICO E ANÁLISE DE PERFIL"),
    paragraphs(content.diagnostico_perfil),
    paragraph("O diagnóstico está conectado à síntese dos padrões relacionais do Relatório Lifenergy V1 do avaliado.", {
      italic: true,
      color: "666666",
    }),

    heading2("4.1 – Avaliação do Colaborador / Avaliado"),
    table(attributeRows, { widths: [2200, 1600, 6200] }),
    paragraph(
      "ⓘ Escala de Referência: 0% a 29% = Inferior / 30% a 49% = Média inferior / 50% a 69% = Média / 70% a 89% = Média Superior / 90% a 100% = Superior",
      { italic: true, color: "666666" }
    ),

    heading2("4.2 e 4.3 – Pontos Fortes e Oportunidades de Melhoria"),
    table(strengthsOpportunitiesRows, { widths: [5000, 5000] }),

    heading1("SEÇÃO 5 – COMPETÊNCIAS A DESENVOLVER"),
    paragraph("Com base no diagnóstico, seguem as competências prioritárias a serem desenvolvidas no período de vigência deste PDI. A estratégia de desenvolvimento descreve a prática ligada à competência; o resultado consolidado dessa prática está descrito na Seção 6."),
    table(competencyRows, { widths: [1900, 1400, 1400, 2600, 3300] }),

    heading1("SEÇÃO 6 – OBJETIVOS DE DESENVOLVIMENTO"),
    paragraph("Cada objetivo expressa o resultado consolidado que a respectiva estratégia da Seção 5 deve produzir ao longo do tempo — não a ação em si."),
    heading2("6.1 – Objetivos de Curto Prazo (até 6 meses)"),
    table(shortObjectiveRows, { widths: [600, 3200, 3600, 1400, 1200] }),

    heading2("6.2 – Objetivos de Médio Prazo (até 12 meses)"),
    table(mediumObjectiveRows, { widths: [600, 3200, 3600, 1400, 1200] }),

    heading2("6.3 – Direcionamento de Longo Prazo (2 a 3 anos)"),
    table(longTermRows, { widths: [2800, 3700, 3700] }),

    heading1("SEÇÃO 7 – PLANO DE AÇÃO 70-20-10"),
    paragraph("As ações abaixo foram adaptadas às atividades reais do cargo e ao contexto de desenvolvimento informado, sempre que esses dados estiverem disponíveis. Cada competência combina experiência prática (70%), aprendizagem social (20%) e aprendizagem formal (10%)."),
    actionPlanBlock(content),

    heading1("SEÇÃO 8 – INDICADORES E EVIDÊNCIAS DE EVOLUÇÃO"),
    paragraph("Os indicadores abaixo devem apoiar o acompanhamento do progresso e a verificação objetiva da evolução comportamental."),
    table(indicatorRows, { widths: [2200, 3000, 2600, 2600, 1200] }),

    heading1("SEÇÃO 9 – APOIO E SUPORTE NECESSÁRIO"),
    paragraphs(content.apoio_suporte_necessario),

    heading1("SEÇÃO 10 – MONITORAMENTO E AVALIAÇÃO"),
    heading2("10.1 – Cronograma de Acompanhamento"),
    paragraph("Os checkpoints devem ocorrer com regularidade, preferencialmente a cada trimestre, para revisar objetivos, atualizar status das ações e registrar aprendizados."),
    table(monitoringRows, { widths: [2000, 1600, 2300, 3000, 2500] }),

    heading1("SEÇÃO 11 – ASSINATURAS E APROVAÇÕES"),
    paragraph("Todas as partes envolvidas devem assinar este documento, confirmando ciência, concordância e comprometimento com o Plano de Desenvolvimento Individual."),
    table(signatureRows, { widths: [3100, 4800, 2100] }),
    heading2("Declaração de Ciência e Comprometimento"),
    paragraph("Ao assinar este documento, todas as partes envolvidas declaram estar cientes dos objetivos, ações e responsabilidades definidos neste Plano de Desenvolvimento Individual, comprometendo-se a apoiar ativamente a execução e o acompanhamento das atividades previstas, em conformidade com as políticas e diretrizes de Gestão de Pessoas da organização."),

    paragraph(`Data de geração: ${applicationDate || formatDate(new Date().toISOString())}`, {
      italic: true,
      color: "666666",
    }),
  ].join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:document
    xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
    xmlns:o="urn:schemas-microsoft-com:office:office"
    xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
    xmlns:v="urn:schemas-microsoft-com:vml"
    xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"
    xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
    xmlns:w10="urn:schemas-microsoft-com:office:word"
    xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"
    xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"
    xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk"
    xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml"
    xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
    mc:Ignorable="w14 wp14">
    <w:body>
      ${body}
      <w:sectPr>
        <w:headerReference w:type="default" r:id="rId3"/>
        <w:footerReference w:type="default" r:id="rId2"/>
        <w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>
        <w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="850" w:header="708" w:footer="708" w:gutter="0"/>
      </w:sectPr>
    </w:body>
  </w:document>`;
}

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="21"/></w:rPr></w:rPrDefault>
    <w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="260" w:lineRule="auto"/></w:pPr></w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:color w:val="0F2D4A"/><w:sz w:val="34"/></w:rPr><w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:color w:val="0F2D4A"/><w:sz w:val="27"/></w:rPr><w:pPr><w:spacing w:before="300" w:after="150"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:b/><w:color w:val="0F2D4A"/><w:sz w:val="23"/></w:rPr><w:pPr><w:spacing w:before="200" w:after="100"/></w:pPr></w:style>
</w:styles>`;

const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr><w:jc w:val="center"/></w:pPr>
    <w:r><w:rPr><w:color w:val="666666"/><w:sz w:val="18"/></w:rPr><w:t>Plataforma Lifenergy · PDI Lifenergy · Biblioteca Corporativa Inteligente</w:t></w:r>
  </w:p>
</w:ftr>`;

const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

const documentRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
</Relationships>`;

function coreXml() {
  const now = new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    <dc:title>PLANO DE DESENVOLVIMENTO INDIVIDUAL – PDI</dc:title>
    <dc:creator>Plataforma Lifenergy</dc:creator>
    <cp:lastModifiedBy>Plataforma Lifenergy</cp:lastModifiedBy>
    <cp:keywords>Motor ${LIFENERGY_PDI_ENGINE_VERSION}; Prompt ${LIFENERGY_PDI_PROMPT_VERSION}; Template ${LIFENERGY_PDI_TEMPLATE_VERSION}</cp:keywords>
    <dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
    <dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
  </cp:coreProperties>`;
}

const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Plataforma Lifenergy</Application>
</Properties>`;

function makeCrcTable() {
  const table: number[] = [];
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const crcTable = makeCrcTable();

function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);
  const dosDate =
    ((date.getFullYear() - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  return { dosTime, dosDate };
}

function createZip(entries: Array<{ name: string; data: string | Buffer }>) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  const { dosTime, dosDate } = dosDateTime();

  for (const entry of entries) {
    const nameBuffer = Buffer.from(entry.name, "utf8");
    const dataBuffer = Buffer.isBuffer(entry.data)
      ? entry.data
      : Buffer.from(entry.data, "utf8");
    const crc = crc32(dataBuffer);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(dataBuffer.length, 18);
    localHeader.writeUInt32LE(dataBuffer.length, 22);
    localHeader.writeUInt16LE(nameBuffer.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuffer, dataBuffer);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(dataBuffer.length, 20);
    centralHeader.writeUInt32LE(dataBuffer.length, 24);
    centralHeader.writeUInt16LE(nameBuffer.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    centralParts.push(centralHeader, nameBuffer);

    offset += localHeader.length + nameBuffer.length + dataBuffer.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, end]);
}

export function buildLifenergyPdiDocx(
  data: LifenergyPdiData,
  content: LifenergyPdiGeneratedContent
) {
  const logoMedia = getOrganizationLogoMedia(data.reportData);
  const entries: Array<{ name: string; data: string | Buffer }> = [
    { name: "[Content_Types].xml", data: contentTypesXml },
    { name: "_rels/.rels", data: relsXml },
    { name: "docProps/core.xml", data: coreXml() },
    { name: "docProps/app.xml", data: appXml },
    { name: "word/_rels/document.xml.rels", data: documentRelsXml },
    { name: "word/_rels/header1.xml.rels", data: buildHeaderRelsXml(logoMedia) },
    { name: "word/styles.xml", data: stylesXml },
    { name: "word/footer1.xml", data: footerXml },
    {
      name: "word/header1.xml",
      data: buildLogoHeaderXml(
        data.reportData,
        `PDI Lifenergy – ${data.reportData.response.full_name}`,
        "Plataforma Lifenergy · PDI Lifenergy · Biblioteca Corporativa Inteligente"
      ),
    },
    { name: "word/document.xml", data: buildDocumentXml(data, content) },
  ];

  if (logoMedia) {
    entries.push({ name: `word/media/company_logo.${logoMedia.extension}`, data: logoMedia.buffer });
  }

  return createZip(entries);
}

/** Separate, prospective V2 renderer. The historical renderer above is unchanged. */
export function buildCorporateV2Docx(
  data: import("../reports/lifenergyV1Types").LifenergyV1ReportData,
  draft: import("./corporateV2Model").CorporatePdiV2Draft,
  source: import("./corporateV2AI").CorporateV2Source
) {
  const c = draft.context;
  const summary = draft.coverSummary;
  const rank = {essential:"1 — Essencial",important:"2 — Importante",complementary:"3 — Complementar"};
  const status = {reported:"Relatado",hypothesis:"Hipótese",proposed:"Proposta",not_evaluated:"Não avaliado"};
  const label = (e: import("./corporateV2Model").CorporatePdiV2Evidence) => e.origin === "lifenergy" ? "Relatório Lifenergy V2" :
    e.origin === "operational_context" ? "Contexto operacional" : source.corporateDocuments.find(d=>d.id===e.sourceId)?.title || e.sourceId;
  const sources = (es: import("./corporateV2Model").CorporatePdiV2Evidence[]) => es.map(e=>paragraph(status[e.status]+": "+label(e)+" — "+e.description+" ["+e.sourceId+" | "+e.sourceVersion+"]",{size:18,color:"536566"})).join("");
  const textOr = (v: unknown) => cleanXmlText(v) || "Não informado";
  const pageBreak = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  const card = (title: string, detail: string, fill: string, dark = false) =>
    '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblCellMar><w:top w:w="120" w:type="dxa"/><w:left w:w="220" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="220" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tr><w:tc><w:tcPr><w:tcW w:w="9900" w:type="dxa"/><w:shd w:fill="'+fill+'"/></w:tcPr>'+
    paragraph(title,{bold:true,color:dark?"FFFFFF":"146B69",size:dark?32:22})+
    paragraph(detail,{color:dark?"FFFFFF":"263E41",size:dark?23:20})+'</w:tc></w:tr></w:tbl>';
  const body: string[] = [
    card("Plano Lifenergy de Desenvolvimento Corporativo.",c.jobTitle+" · "+c.organizationName,"075A59",true),
    paragraph(data.response.full_name+"  |  Proposta para pactuação · 180 dias",{color:"146B69",bold:true,size:20}),
    card("Onde queremos chegar",c.strategicDelivery,"D9EEEA"),
    card("Hoje / O que sabemos",summary.today,"F0F6F4"),
    card("30 dias",summary.day30,"E5F1ED"),
    card("90 dias",summary.day90,"D9EEEA"),
    card("180 dias",summary.day180,"C7E6E0"),
    paragraph("Primeiros passos: "+summary.firstSteps,{size:20}),
    paragraph("Apoio: "+summary.support,{size:20}),
    pageBreak,
    heading1("1. Identificação"),
    fieldLine("Profissional",data.response.full_name),fieldLine("Empresa",c.organizationName),fieldLine("Segmento",c.segment),
    fieldLine("Cargo",c.jobTitle),fieldLine("Área",textOr(c.department)),fieldLine("Nível funcional",c.functionalLevel),
    fieldLine("Aplicação",data.journey.code),fieldLine("Data da aplicação",formatDate(data.response.application_date)),
    fieldLine("Horizonte","180 dias a partir da data pactuada"),
    paragraph("Plano proposto para validação conjunta. Não constitui avaliação de desempenho ou registro de evolução."),
    heading1("2. Entrega estratégica esperada"),paragraphs(c.strategicDelivery),heading2("Atribuições e responsabilidades"),paragraphs(c.responsibilities),
    fieldLine("Desafios informados",textOr(c.challenges)),fieldLine("Indicadores atuais",textOr(c.currentIndicators)),fieldLine("Recursos e apoio informados",textOr(c.resourcesAndSupport)),
    heading1("3. Síntese Lifenergy e recursos individuais"),paragraphs(draft.initialSynthesis),paragraphs(draft.resources),
  ];
  // All values below are read from the archived calculation, without recalculation.
  const calc = source.report.calculation;
  const pct = (n: unknown) => typeof n === "number" && Number.isFinite(n) ? (n*100).toFixed(1).replace(".",",")+"%" : "Não disponível";
  const vortex=calc?.aggregates?.vortex;
  body.push(heading2("Energia e trajetória — dados do relatório de origem"),
    table([["Vórtice","Energia total (revelada + projeção)","Energia diretamente revelada"],...(["consigo","outro","todo"] as const).map(k=>[({consigo:"Relação consigo",outro:"Relação com o outro",todo:"Relação com o todo"})[k],pct(vortex?.[k]?.totalPct),pct(vortex?.[k]?.measuredPct)])],{widths:[3400,3200,3200]}),
    paragraph("Medidas do modelo Lifenergy arquivado; não representam notas de competência ou desempenho."),
    fieldLine("Clareza",pct(calc?.clarityMean)),fieldLine("Fração medida",pct(calc?.measuredFraction)),fieldLine("Transformação",pct(calc?.transformationMean)),
    paragraph("Os pontos de conexão utilizados na matriz abaixo são vinculados à trilha arquivada, sem novas classificações."),
    heading1("4. Direção de desenvolvimento"),paragraphs(draft.strategicDirection),
    heading1("5. Matriz pessoa–contexto–entrega"));
  for (const comp of draft.competencies) {
    body.push(heading2(comp.code+" · "+comp.name+" | "+rank[comp.priority]),paragraphs(comp.definition),
      fieldLine("Ponto de conexão",comp.connectionPoint||"Não associado"),fieldLine("Comportamento observável",comp.observableBehavior),fieldLine("Entrega esperada",comp.expectedDelivery),
      fieldLine("Complexidade requerida proposta",comp.proposedComplexity+" de 5"),fieldLine("Nível atual","Não avaliado"),sources(comp.evidence));
  }
  body.push(paragraph("Escala proposta de complexidade do trabalho: 1 execução orientada; 2 execução autônoma; 3 análise e integração; 4 coordenação complexa; 5 direção estratégica. Não é uma nota do profissional."),
    heading1("6. Ciclo Lifenergy 4D"),
    table([["Movimento","Aplicação proposta"],["D1 Diagnosticar",draft.developmentCycle.diagnose],["D2 Decodificar",draft.developmentCycle.decode],["D3 Desenvolver",draft.developmentCycle.develop],["D4 Durabilizar",draft.developmentCycle.sustain]],{widths:[2700,7100]}),
    heading1("7. Sequência priorizada"),
    table([["Prioridade","Competência","Entrega"],...draft.competencies.slice().sort((a,b)=>rank[a.priority].localeCompare(rank[b.priority])).map(x=>[rank[x.priority],x.name,x.expectedDelivery])],{widths:[2100,3100,4600]}),
    heading1("8. Objetivos de 30, 90 e 180 dias"));
  for (const day of [30,90,180]) {
    body.push(heading2(day+" dias"));
    for (const o of draft.objectives.filter(x=>x.milestone===day)) {
      body.push(paragraph(o.competencyCode+" — "+o.objective,{bold:true}),fieldLine("Entrega",o.expectedDelivery),fieldLine("Aceite",o.acceptanceCriterion),sources(o.evidence));
    }
  }
  body.push(heading1("9. Plano de ação e práticas de desenvolvimento"));
  for (const o of draft.objectives) {
    body.push(heading2(o.milestone+" dias · "+o.competencyCode));
    for (const a of o.actions) body.push(paragraph(a.description,{bold:true}),fieldLine("Prazo","Dia "+a.dueDay),fieldLine("Responsável",a.responsible),fieldLine("Apoio",textOr(a.support)),fieldLine("Dependências",a.dependencyCodes?.join(", ")||"Nenhuma indicada"),fieldLine("Evidência esperada",a.expectedEvidence));
  }
  body.push(paragraph("Atividade reflexiva Lifenergy: a selecionar no catálogo homologado, se pertinente. Nenhum enunciado foi criado automaticamente."),
    heading1("10. Apoio organizacional"),...draft.proposedSupport.map(x=>paragraph(x)),
    heading1("11. Indicadores e evidências"));
  for (const o of draft.objectives) {
    body.push(heading2(o.milestone+" dias · "+o.competencyCode));
    for (const i of o.indicators) body.push(paragraph(i.name,{bold:true}),fieldLine("Unidade",i.unit),fieldLine("Fórmula ou critério",i.formulaOrCriterion),fieldLine("Fonte prevista",i.source),fieldLine("Linha de base",i.baseline??"Não avaliada"),fieldLine("Meta proposta",i.proposedTarget),fieldLine("Prazo","Dia "+i.dueDay));
  }
  body.push(heading1("12. Critérios de avaliação propostos"),paragraph("O aceite de cada entrega deve ser pactuado pela liderança, com base na evidência indicada no plano. Não há avaliação efetuada nem pontuação atribuída."),
    heading1("13. Critérios de revisão e sustentação"),...draft.reviewCriteria.map(x=>fieldLine(x.milestone+" dias",x.criterion)),
    heading1("14. Referências e rastreabilidade"),
    fieldLine("Relatório Lifenergy V2",source.sourceReportId+" | "+source.sourceReportVersion),fieldLine("Data do relatório",formatDate(source.sourceReportCreatedAt)),
    fieldLine("Contexto operacional","contexto_operacional_v2 | "+data.response.id),
    ...source.corporateDocuments.map(d=>fieldLine(d.title,d.id+" | "+(d.updated_at||d.created_at))),
    heading1("15. Arquitetura da proposta"),paragraph("Relatório Lifenergy V2 arquivado + contexto operacional validado + Biblioteca Corporativa → matriz de competências → objetivos, ações, indicadores e documento. Sem recálculo do relatório e sem retroalimentação."),
    heading1("16. Formalização"),fieldLine("Liderança responsável",c.leaderName||"A preencher na pactuação"),fieldLine("Responsável Lifenergy",c.lifenergyResponsibleName||"A preencher na pactuação"),fieldLine("Data de início",c.startDate||"A definir na pactuação"),
    paragraph("Assinatura do profissional: __________________________________"),paragraph("Assinatura da liderança: __________________________________"),paragraph("Assinatura do responsável Lifenergy: _________________________"));
  const document = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>'+body.join("")+'<w:sectPr><w:headerReference w:type="default" r:id="rId3"/><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1550" w:right="1000" w:bottom="1050" w:left="1000" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const logoMedia=getOrganizationLogoMedia(data);
  const entries: Array<{name:string;data:string|Buffer}>=[
    {name:"[Content_Types].xml",data:contentTypesXml},{name:"_rels/.rels",data:relsXml},
    {name:"docProps/core.xml",data:coreXml().replace(/<cp:keywords>.*?<\/cp:keywords>/,"<cp:keywords>PDI Corporativo Lifenergy V2 · 1.5.29</cp:keywords>")},{name:"docProps/app.xml",data:appXml},
    {name:"word/_rels/document.xml.rels",data:documentRelsXml},{name:"word/_rels/header1.xml.rels",data:buildHeaderRelsXml(logoMedia)},
    {name:"word/styles.xml",data:stylesXml.replaceAll("0F2D4A","146B69")},{name:"word/footer1.xml",data:footerXml.replace("Plataforma Lifenergy · PDI Lifenergy · Biblioteca Corporativa Inteligente","Lifenergy Digital · PDI Corporativo V2")},
    {name:"word/header1.xml",data:buildLogoHeaderXml(data,"Lifenergy Digital","PDI Corporativo V2 · Proposta para pactuação")},
    {name:"word/document.xml",data:document},
  ];
  if(logoMedia) entries.push({name:"word/media/company_logo."+logoMedia.extension,data:logoMedia.buffer});
  return createZip(entries);
}
