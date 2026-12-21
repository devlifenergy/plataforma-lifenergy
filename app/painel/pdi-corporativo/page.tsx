import Link from "next/link";
import { GeneratePdiButton } from "@/components/application/GeneratePdiButton";
import { LicenseBalanceCards } from "@/components/application/LicenseBalanceCards";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { listPdiPageData, savePdiContext } from "@/services/pdi/actions";
import { extractCorporateV2LibraryOptions } from "@/services/pdi/corporateV2Library";
import { CORPORATE_PDI_FUNCTIONAL_LEVELS } from "@/services/pdi/corporateV2Model";
import { getCorporateDocumentCategoryLabel } from "@/services/pdi/corporateKnowledge";
import { getCurrentOrganizationLicenseSummary } from "@/services/licensing/licenseGuard";

function normalizeCpf(value: string | null) { return String(value ?? "").replace(/\D/g, ""); }
function formatCpf(value: string | null) { const d = normalizeCpf(value); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : "CPF não informado"; }

function Field({ name, label, value, required = false }: { name: string; label: string; value?: string | null; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}{required ? " *" : ""}</span><input name={name} required={required} defaultValue={value ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#00838F]" /></label>;
}
function Area({ name, label, value, required = false }: { name: string; label: string; value?: string | null; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}{required ? " *" : ""}</span><textarea name={name} required={required} rows={3} defaultValue={value ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3 leading-6 outline-none focus:border-[#00838F]" /></label>;
}

export default async function PdiCorporativoPage() {
  const [{ candidates, libraryStatus, documents }, licenseSummary] = await Promise.all([
    listPdiPageData(),
    getCurrentOrganizationLicenseSummary(),
  ]);
  const missingLabels = libraryStatus.missing.map(getCorporateDocumentCategoryLabel);
  const corporateOptions = extractCorporateV2LibraryOptions(documents);
  const reportCandidates = (candidates as any[]).filter((candidate) => Boolean(candidate.generatedReport));
  const groups = new Map<string, any[]>();
  for (const candidate of reportCandidates) {
    const key = normalizeCpf(candidate.cpf) || `sem-cpf-${candidate.responseId}`;
    groups.set(key, [...(groups.get(key) ?? []), candidate]);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00838F]">Desenvolvimento corporativo</p>
        <h1 className="mt-1 text-3xl font-bold text-[#173A40]">PDI Corporativo</h1>
        <p className="mt-2 max-w-4xl text-slate-500">A listagem é agrupada por CPF. Cada Relatório Lifenergy gera um PDI Corporativo próprio, direcionado pelo cargo informado no Contexto Operacional.</p>
      </div>

      <LicenseBalanceCards summary={licenseSummary} show={["corporate"]} />

      {!libraryStatus.ready ? (
        <Card><div className="rounded-2xl bg-amber-50 p-5 text-amber-900"><p className="font-bold">Biblioteca Corporativa pendente</p><p className="mt-2 text-sm leading-6">Documentos obrigatórios: {missingLabels.join("; ")}.</p><Link href="/painel/biblioteca" className="mt-4 inline-flex rounded-full bg-[#215266] px-4 py-2 text-sm font-bold text-white">Abrir Biblioteca Corporativa</Link></div></Card>
      ) : null}

      {reportCandidates.length === 0 ? (
        <Card><p className="rounded-xl bg-slate-50 px-4 py-4 text-[15px] text-slate-500">Nenhum Relatório Lifenergy disponível para geração de PDI Corporativo.</p></Card>
      ) : Array.from(groups.entries()).map(([cpfKey, items]) => (
        <Card key={cpfKey}>
          <div className="mb-5 border-b border-slate-200 pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00838F]">CPF</p>
            <h2 className="mt-1 text-xl font-bold text-[#173A40]">{formatCpf(items[0]?.cpf ?? null)}</h2>
            <p className="mt-1 text-sm text-slate-500">{items[0]?.participantName}</p>
          </div>

          <div className="space-y-4">
            {items.map((candidate) => {
              const ctx = candidate.context;
              const hasCargo = corporateOptions.jobTitles.includes(ctx?.current_job_title ?? "");
              const hasRequiredContext = hasCargo && CORPORATE_PDI_FUNCTIONAL_LEVELS.includes(ctx?.functional_level) && Boolean(ctx?.responsibilities?.trim() && ctx?.strategic_delivery?.trim());
              const generated = (candidate.generatedPdis ?? []).some((item: any) => item.pdi_type === "corporate");
              const noLicense = !generated && licenseSummary.pdiCorporate.available <= 0;
              const blocked = generated ? null : !libraryStatus.ready
                ? "Complete a Biblioteca Corporativa antes de gerar o PDI."
                 : !corporateOptions.segment
                  ? "Revise o segmento de atuação na Biblioteca Corporativa antes de gerar o PDI."
                  : !hasRequiredContext
                  ? "Informe e salve o cargo, nível funcional, atribuições e entrega estratégica no Contexto Operacional."
                  : noLicense
                    ? "Sem licenças disponíveis para gerar um novo PDI Corporativo."
                    : null;

              return (
                <div key={candidate.responseId} className="rounded-2xl border border-slate-200 p-5">
                  <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
                    <div>
                      <p className="text-sm font-semibold text-[#00838F]">Relatório {candidate.code}</p>
                      <p className="mt-2 text-sm text-slate-600">Cargo: <strong>{ctx?.current_job_title || "não informado"}</strong> · Área: {ctx?.current_area || "-"}</p>
                      <p className="mt-1 text-xs text-slate-500">{generated ? "PDI Corporativo já gerado e salvo" : "Aguardando geração"}</p>
                    </div>
                    <GeneratePdiButton responseId={candidate.responseId} pdiType="corporate" label={generated ? "Baixar PDI Corporativo" : "Gerar PDI Corporativo"} disabledReason={blocked} />
                  </div>

                  <details className="mt-4 rounded-xl bg-slate-50 p-4">
                    <summary className="cursor-pointer list-none font-bold text-[#173A40] underline">Contexto Operacional do PDI</summary>
                    <form action={savePdiContext} className="mt-4 space-y-4">
                      <input type="hidden" name="journey_response_id" value={candidate.responseId} />
                      <input type="hidden" name="pdi_type" value="corporate" />
                      <p className="text-sm text-slate-600">Cargos, áreas e segmento são obtidos da Biblioteca Corporativa desta empresa. Nome da empresa e segmento não são campos deste formulário.</p>
                      {corporateOptions.needsReview.length > 0 ? (
                        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                          {corporateOptions.needsReview.join(" ")}
                        </div>
                      ) : null}
                      <div className="grid gap-4 md:grid-cols-2">
                        <label className="block">
                          <span className="mb-2 block text-sm font-semibold text-slate-700">Cargo do profissional *</span>
                          <select name="current_job_title" required defaultValue={ctx?.current_job_title ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3">
                            <option value="">Selecione o cargo</option>
                            {corporateOptions.jobTitles.map((title) => <option key={title} value={title}>{title}</option>)}
                          </select>
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-sm font-semibold text-slate-700">Área ou departamento (opcional)</span>
                          <select name="current_area" defaultValue={ctx?.current_area ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3">
                            <option value="">Não informado</option>
                            {corporateOptions.departments.map((area) => <option key={area} value={area}>{area}</option>)}
                          </select>
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-sm font-semibold text-slate-700">Nível funcional *</span>
                          <select name="functional_level" required defaultValue={ctx?.functional_level ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3">
                            <option value="">Selecione o nível</option>
                            {CORPORATE_PDI_FUNCTIONAL_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                          </select>
                        </label>
                      </div>
                      <Area name="responsibilities" label="Principais atribuições e responsabilidades" value={ctx?.responsibilities} required />
                      <Area name="strategic_delivery" label="Entrega estratégica esperada" value={ctx?.strategic_delivery} required />
                      <Area name="current_challenges" label="Principais desafios profissionais" value={ctx?.current_challenges} />
                      <Area name="current_indicators" label="Indicadores e resultados atuais" value={ctx?.current_indicators} />
                      <Area name="resources_and_support" label="Recursos e apoios disponíveis" value={ctx?.resources_and_support} />
                      <div className="border-t border-slate-200 pt-4">
                        <h3 className="mb-3 font-semibold text-[#173A40]">Dados para formalização (opcionais nesta etapa)</h3>
                        <div className="grid gap-4 md:grid-cols-2">
                          <Field name="manager_name" label="Nome da liderança responsável" value={ctx?.manager_name} />
                          <Field name="lifenergy_responsible_name" label="Responsável pelo acompanhamento Lifenergy" value={ctx?.lifenergy_responsible_name} />
                          <label className="block">
                            <span className="mb-2 block text-sm font-semibold text-slate-700">Data de início do PDI</span>
                            <input type="date" name="pdi_start_date" defaultValue={ctx?.pdi_start_date ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
                          </label>
                        </div>
                      </div>
                      <div className="flex justify-end"><Button type="submit">Salvar Contexto Operacional</Button></div>
                    </form>
                  </details>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}
