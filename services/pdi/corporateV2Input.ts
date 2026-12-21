import type { PdiContextRecord, OrganizationDocumentForPdi } from "./corporateKnowledge";
import { extractCorporateV2LibraryOptions } from "./corporateV2Library";
import {
  type CorporatePdiV2Context,
  type CorporatePdiV2FunctionalLevel,
  validateCorporatePdiV2Context,
} from "./corporateV2Model";

/** Inputs are derived from saved context and corporate library, not evaluation guesses. */
export function buildCorporateV2Context(params: {
  organization: { id: string; name: string };
  context: PdiContextRecord | null;
  documents: Pick<OrganizationDocumentForPdi, "id" | "category" | "content_text">[];
}): { context: CorporatePdiV2Context; segmentSourceDocumentIds: string[] } {
  const { organization, context, documents } = params;
  const options = extractCorporateV2LibraryOptions(documents);
  const c = context;
  const level = c?.functional_level ?? "";
  const start = c?.pdi_start_date;
  const date = start && /^\d{4}-\d{2}-\d{2}$/.test(start)
    ? start.split("-").reverse().join("/") : null;
  const result: CorporatePdiV2Context = {
    organizationId: organization.id,
    organizationName: organization.name,
    segment: options.segment ?? "",
    jobTitle: c?.current_job_title ?? "",
    department: c?.current_area ?? null,
    functionalLevel: level as CorporatePdiV2FunctionalLevel,
    responsibilities: c?.responsibilities ?? "",
    strategicDelivery: c?.strategic_delivery ?? "",
    challenges: c?.current_challenges ?? null,
    currentIndicators: c?.current_indicators ?? null,
    resourcesAndSupport: c?.resources_and_support ?? null,
    leaderName: c?.manager_name ?? null,
    lifenergyResponsibleName: c?.lifenergy_responsible_name ?? null,
    startDate: date,
  };
  const errors = validateCorporatePdiV2Context(result).errors;
  if (!options.jobTitles.includes(result.jobTitle)) errors.push("Cargo não consta da Biblioteca Corporativa.");
  if (result.department && !options.departments.includes(result.department)) errors.push("Área não consta da Biblioteca Corporativa.");
  if (errors.length) throw new Error("PDI Corporativo bloqueado. " + errors.join(" "));
  return { context: result, segmentSourceDocumentIds: options.segmentSourceDocumentIds };
}
