import { createAdminClient } from "@/lib/supabaseAdmin";
import { loadPdiContextAndCorporateKnowledge } from "./corporateKnowledge";
import { buildCorporateV2Context } from "./corporateV2Input";

export const CORPORATE_V2_REPORT_VERSION = "lifenergy_v2_canonico_20261217";

/**
 * Source adapter for the prospective V2 model. Call only after the existing
 * report endpoint has authorized the response and organization. No recalculation,
 * no historical updates, no report generation and no future tracking.
 */
export async function loadCorporateV2Source(params: {
  organization: { id: string; name: string };
  responseId: string;
}) {
  const admin = createAdminClient();
  const [result, knowledge] = await Promise.all([
    admin.from("generated_reports")
      .select("id, report_version, generated_content_json, created_at")
      .eq("organization_id", params.organization.id)
      .eq("journey_response_id", params.responseId)
      .eq("report_version", CORPORATE_V2_REPORT_VERSION)
      .eq("format", "docx").eq("status", "generated")
      .maybeSingle(),
    loadPdiContextAndCorporateKnowledge({
      organizationId: params.organization.id,
      responseId: params.responseId,
      pdiType: "corporate",
    }),
  ]);
  if (result.error) throw new Error(result.error.message);
  const source = result.data;
  const content = source?.generated_content_json;
  if (!source || !content || !content.narrative || !content.calculation ||
      !Array.isArray(content.calculation.trail) || !Array.isArray(content.fractals)) {
    throw new Error("PDI Corporativo V2 bloqueado. Relatório Lifenergy V2 canônico não localizado ou incompleto.");
  }
  const adapted = buildCorporateV2Context({
    organization: params.organization,
    context: knowledge.pdiContext,
    documents: knowledge.corporateDocuments,
  });
  return {
    ...adapted,
    sourceReportId: source.id,
    sourceReportVersion: source.report_version,
    sourceReportCreatedAt: source.created_at,
    // Exclude archive bytes and personal identifiers. Consume the archived model.
    report: {
      narrative: content.narrative,
      calculation: content.calculation,
      fractals: content.fractals,
      schemaVersion: content.schema_version,
    },
    corporateDocuments: knowledge.corporateDocuments,
  };
}
