import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";
import {
  generateLifenergyPdiContent,
  isLifenergyPdiGeneratedContent,
} from "@/services/pdi/lifenergyPdiAI";
import { buildLifenergyPdiDataFromReportData } from "@/services/pdi/lifenergyPdiData";
import {
  buildLifenergyPdiDocx,
  buildLifenergyPdiFileName,
} from "@/services/pdi/lifenergyPdiDocx";
import type {
  LifenergyPdiData,
  LifenergyPdiGeneratedContent,
  LifenergyPdiType,
} from "@/services/pdi/lifenergyPdiTypes";
import {
  LIFENERGY_PDI_ENGINE_VERSION,
  LIFENERGY_PDI_FORMAT,
  LIFENERGY_PDI_PROMPT_VERSION,
  LIFENERGY_PDI_TEMPLATE_VERSION,
  LIFENERGY_PDI_VERSION,
} from "@/services/pdi/lifenergyPdiTypes";
import { loadLifenergyV1ReportData } from "@/services/reports/lifenergyV1Data";
import { assertLicenseAvailable } from "@/services/licensing/licenseGuard";
import { CORPORATE_PDI_V2_MODEL } from "@/services/pdi/corporateV2Model";
import { loadCorporateV2Source } from "@/services/pdi/corporateV2Source";
import { generateCorporateV2Draft } from "@/services/pdi/corporateV2AI";
import { buildCorporateV2Docx } from "@/services/pdi/lifenergyPdiDocx";
import { logAuditEvent } from "@/services/audit/auditLog";

type RouteContext = {
  params: Promise<{ responseId: string }>;
};

function contentDispositionFileName(fileName: string) {
  const safeFallback = fileName.replace(/[^a-zA-Z0-9_.-]+/g, "_");
  return `attachment; filename="${safeFallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function readPdiType(url: URL): LifenergyPdiType {
  return url.searchParams.get("type") === "corporate" ? "corporate" : "relational";
}

async function findStoredPdi(responseId: string, pdiType: LifenergyPdiType) {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("generated_pdis")
    .select(
      "id, source_snapshot_json, generated_content_json, file_name, engine_version, prompt_version, template_version"
    )
    .eq("journey_response_id", responseId)
    .eq("pdi_type", pdiType)
    .eq("pdi_version", LIFENERGY_PDI_VERSION)
    .eq("format", LIFENERGY_PDI_FORMAT)
    .eq("status", "generated")
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data;
}

async function storePdi(params: {
  data: LifenergyPdiData;
  content: LifenergyPdiGeneratedContent;
  model: string;
  fileName: string;
}) {
  const admin = createAdminClient();
  const reportData = params.data.reportData;

  const { error } = await admin.from("generated_pdis").upsert(
    {
      organization_id: reportData.organization.id,
      journey_id: reportData.journey.id,
      journey_response_id: reportData.response.id,
      pdi_type: params.data.pdiType,
      pdi_version: LIFENERGY_PDI_VERSION,
      format: LIFENERGY_PDI_FORMAT,
      status: "generated",
      generated_by: reportData.profile.id,
      source_report_id: params.data.sourceReportId,
      model: params.model,
      engine_version: LIFENERGY_PDI_ENGINE_VERSION,
      prompt_version: LIFENERGY_PDI_PROMPT_VERSION,
      template_version: LIFENERGY_PDI_TEMPLATE_VERSION,
      source_snapshot_json: params.data,
      generated_content_json: params.content,
      file_name: params.fileName,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "journey_response_id,pdi_version,format,pdi_type" }
  );

  if (error) throw new Error(error.message);
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { responseId } = await context.params;
    const url = new URL(request.url);
    const pdiType = readPdiType(url);
    const shouldRegenerate = url.searchParams.get("regenerate") === "1";

    if (!responseId) return jsonError("Resposta não informada.", 400);

    const reportData = await loadLifenergyV1ReportData(responseId);

    // A regeneração do PDI é permitida ao usuário autorizado da empresa,
    // especialmente quando documentos corporativos forem atualizados.
    let pdiData: LifenergyPdiData;
    let content: LifenergyPdiGeneratedContent;
    let fileName = `PDI_Lifenergy_${reportData.response.full_name}.docx`;

    const existingStored = await findStoredPdi(responseId, pdiType);
    if (pdiType === "corporate") {
      const v2 = await findCorporateV2(reportData.organization.id, responseId);
      if (v2) return archivedCorporateV2(v2);
      // Preserve the historical corporate document, including on regenerate requests.
      if (!existingStored) return generateCorporateV2(reportData);
      if (!existingStored.source_snapshot_json || !isLifenergyPdiGeneratedContent(existingStored.generated_content_json)) {
        return jsonError("PDI Corporativo histórico indisponível para leitura; nenhum documento foi substituído.", 409);
      }
    }
    if (!existingStored) {
      await assertLicenseAvailable({
        organizationId: reportData.organization.id,
        kind: pdiType === "corporate" ? "pdi_corporate" : "pdi_relational",
        responseId,
      });
    }
    const stored = shouldRegenerate && pdiType !== "corporate" ? null : existingStored;

    if (
      stored?.generated_content_json &&
      stored?.source_snapshot_json &&
      isLifenergyPdiGeneratedContent(stored.generated_content_json)
    ) {
      pdiData = stored.source_snapshot_json as LifenergyPdiData;
      content = stored.generated_content_json;
      fileName = stored.file_name || buildLifenergyPdiFileName(pdiData);
    } else {
      pdiData = await buildLifenergyPdiDataFromReportData(reportData, { pdiType });
      fileName = buildLifenergyPdiFileName(pdiData);
      const generated = await generateLifenergyPdiContent(pdiData);
      content = generated.content;

      await storePdi({ data: pdiData, content, model: generated.model, fileName });
    }

    const docx = buildLifenergyPdiDocx(pdiData, content);

    await logAuditEvent({
      action: "pdi.generated",
      organizationId: reportData.organization.id,
      organizationName: reportData.organization.name,
      actorProfileId: reportData.profile.id,
      actorName: reportData.profile.name,
      actorEmail: reportData.profile.email,
      entityType: "journey_response",
      entityId: responseId,
      description: `${pdiType === "corporate" ? "PDI Corporativo" : "Trilha Lifenergy"} gerado para ${reportData.response.full_name}.`,
      metadata: {
        journey_id: reportData.journey.id,
        file_name: fileName,
        regenerate: shouldRegenerate,
        reused_existing_document: Boolean(stored),
        pdi_type: pdiType,
        pdi_version: LIFENERGY_PDI_VERSION,
      },
    });

    return new Response(docx as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": contentDispositionFileName(fileName),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao gerar PDI.";
    const status = message.includes("bloqueado") || message.includes("pendentes") || message.includes("Licença") ? 409 : 500;
    return jsonError(message, status);
  }
}

type ReportData = Awaited<ReturnType<typeof loadLifenergyV1ReportData>>;
type ArchivedV2 = { file_name: string | null; generated_content_json: any };
async function findCorporateV2(organizationId: string, responseId: string): Promise<ArchivedV2 | null> {
  const {data,error}=await createAdminClient().from("generated_pdis").select("file_name, generated_content_json")
    .eq("organization_id",organizationId).eq("journey_response_id",responseId).eq("pdi_type","corporate")
    .eq("pdi_version",CORPORATE_PDI_V2_MODEL).eq("format",LIFENERGY_PDI_FORMAT).eq("status","generated").maybeSingle();
  if(error) throw new Error(error.message);
  return data;
}
function docxResponse(bytes: Buffer, fileName: string) {
  return new Response(bytes as unknown as BodyInit,{headers:{
    "Content-Type":"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "Content-Disposition":contentDispositionFileName(fileName),"Cache-Control":"no-store"
  }});
}
function archivedCorporateV2(row: ArchivedV2) {
  const archive=row.generated_content_json?.archive;
  if (typeof archive?.docxBase64!=="string" || !row.file_name) return jsonError("PDI Corporativo V2 arquivado incompleto; nenhuma nova geração realizada.",409);
  const bytes=Buffer.from(archive.docxBase64,"base64");
  if (bytes.length<4 || bytes.readUInt32LE(0)!==0x04034b50) return jsonError("Arquivo PDI V2 inválido; nenhuma nova geração realizada.",409);
  return docxResponse(bytes,row.file_name);
}
async function generateCorporateV2(reportData:ReportData) {
  const responseId=reportData.response.id;
  const organization=reportData.organization;
  const admin=createAdminClient();
  // Never replace or consume another license for a historical version.
  const {data:historical,error:historyError}=await admin.from("generated_pdis").select("pdi_version")
    .eq("organization_id",organization.id).eq("journey_response_id",responseId).eq("pdi_type","corporate").eq("status","generated").limit(1);
  if (historyError) throw new Error(historyError.message);
  if (historical?.length) return jsonError("PDI Corporativo histórico existente; geração de uma segunda versão bloqueada.",409);
  const source=await loadCorporateV2Source({organization,responseId});
  await assertLicenseAvailable({organizationId:organization.id,kind:"pdi_corporate",responseId});
  const {draft,model}=await generateCorporateV2Draft(source,responseId);
  const bytes=buildCorporateV2Docx(reportData,draft,source);
  const safe=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9_-]+/g,"_").slice(0,80);
  const fileName="PDI_Corporativo_Lifenergy_V2_"+safe(reportData.response.full_name)+".docx";
  // Archive immutable generated bytes together with the exact source snapshot.
  const {error}=await admin.from("generated_pdis").insert({
    organization_id:organization.id,journey_id:reportData.journey.id,journey_response_id:responseId,pdi_type:"corporate",
    pdi_version:CORPORATE_PDI_V2_MODEL,format:LIFENERGY_PDI_FORMAT,status:"generated",generated_by:reportData.profile.id,
    source_report_id:source.sourceReportId,model,engine_version:"1.5.29",prompt_version:"corporate_v2_20261220",
    template_version:"corporate_v2_docx_20261220",source_snapshot_json:source,
    generated_content_json:{draft,archive:{docxBase64:bytes.toString("base64")}},file_name:fileName,updated_at:new Date().toISOString()
  });
  if(error) {
    if(error.code==="23505") { const stored=await findCorporateV2(organization.id,responseId); if(stored) return archivedCorporateV2(stored); }
    throw new Error(error.message);
  }
  await logAuditEvent({action:"pdi.generated",organizationId:organization.id,organizationName:organization.name,
    actorProfileId:reportData.profile.id,actorName:reportData.profile.name,actorEmail:reportData.profile.email,
    entityType:"journey_response",entityId:responseId,description:"PDI Corporativo Lifenergy V2 gerado para "+reportData.response.full_name+".",
    metadata:{journey_id:reportData.journey.id,file_name:fileName,pdi_type:"corporate",pdi_version:CORPORATE_PDI_V2_MODEL,source_report_id:source.sourceReportId}});
  return docxResponse(bytes,fileName);
}
