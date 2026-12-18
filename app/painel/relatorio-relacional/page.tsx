import { GenerateReportButton } from "@/components/application/GenerateReportButton";
import { LicenseBalanceCards } from "@/components/application/LicenseBalanceCards";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabaseServer";
import { listJourneys } from "@/services/journeys/actions";
import { getCurrentOrganizationLicenseSummary } from "@/services/licensing/licenseGuard";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { isHistoricalLifenergyVersion } from "@/services/reports/lifenergyHistorical";

function normalizeCpf(value: string | null) {
  return String(value ?? "").replace(/\D/g, "");
}

function formatCpf(value: string | null) {
  const digits = normalizeCpf(value);
  return digits.length === 11 ? digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : "CPF não informado";
}

export default async function RelatorioRelacionalPage() {
  const [journeys, licenseSummary] = await Promise.all([
    listJourneys(),
    getCurrentOrganizationLicenseSummary(),
  ]);

  const completed = journeys.filter((item) => (item.status === "completed" || item.status === "exported") && item.response_id);
  const responseIds = completed.map((item) => item.response_id).filter(Boolean) as string[];
  const generatedV2ByResponse = new Map<string, any>();
  const generatedA3ByResponse = new Map<string, any>();
  const generatedHistoricalByResponse = new Map<string, any>();
  const measuredByResponse = new Map<string,boolean>();

  if (responseIds.length > 0) {
    const supabase = await createClient();
    const [storedRecords,timingRecords]=await Promise.all([
      supabase.from("generated_reports")
        .select("id, journey_response_id, report_version, created_at, file_name")
        .in("journey_response_id",responseIds).eq("status","generated")
        .order("created_at",{ascending:false}),
      createAdminClient().from("journey_response_fractals")
        .select("journey_response_id, response_1_duration_ms, response_2_duration_ms, response_3_duration_ms, timing_capture_version")
        .in("journey_response_id",responseIds)
    ]);
    const {data,error}=storedRecords;
    if(error) throw new Error(error.message);
    if(timingRecords.error)throw new Error("Não foi possível consultar a elegibilidade das aplicações.");
    const groupsByResponse=new Map<string,Array<{response_1_duration_ms:number|null;response_2_duration_ms:number|null;response_3_duration_ms:number|null;timing_capture_version:string|null}>>();
    for(const row of timingRecords.data??[]){
      const arr=groupsByResponse.get(row.journey_response_id)??[];
      arr.push(row);
      groupsByResponse.set(row.journey_response_id,arr);
    }
    for(const [responseId,rows] of groupsByResponse){
      measuredByResponse.set(responseId,rows.length>=1&&rows.length<=3&&rows.every(row=>
        row.timing_capture_version==='focus_elapsed_v1'&&
        [row.response_1_duration_ms,row.response_2_duration_ms,row.response_3_duration_ms]
          .every(ms=>Number.isInteger(ms)&&Number(ms)>0&&Number(ms)<=86400000)
      ));
    }
    for (const report of data ?? []) {
      if (report.report_version === 'lifenergy_v2_canonico_20261217' &&
          !generatedV2ByResponse.has(report.journey_response_id))
        generatedV2ByResponse.set(report.journey_response_id,report);
      if (report.report_version === 'lifenergy_a3_canonico_v10_fiel_20261218' &&
          !generatedA3ByResponse.has(report.journey_response_id))
        generatedA3ByResponse.set(report.journey_response_id,report);
      if (isHistoricalLifenergyVersion(report.report_version) &&
          !generatedHistoricalByResponse.has(report.journey_response_id))
        generatedHistoricalByResponse.set(report.journey_response_id,report);
    }
  }

  const groups = new Map<string, typeof completed>();
  for (const item of completed) {
    const key = normalizeCpf(item.cpf) || `sem-cpf-${item.id}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00838F]">Relatórios</p>
        <h1 className="mt-1 text-3xl font-bold text-[#173A40]">Relatório Lifenergy</h1>
        <p className="mt-2 max-w-4xl text-slate-500">Gere um relatório para cada aplicação concluída. Documentos já gerados podem ser baixados novamente sem consumir nova licença.</p>
      </div>

      <LicenseBalanceCards summary={licenseSummary} show={["individual"]} />

      {completed.length === 0 ? (
        <Card><p className="rounded-xl bg-slate-50 px-4 py-4 text-[15px] text-slate-500">Nenhuma aplicação concluída disponível para geração de relatório.</p></Card>
      ) : (
        Array.from(groups.entries()).map(([cpfKey, items]) => (
          <Card key={cpfKey}>
            <div className="mb-5 border-b border-slate-200 pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00838F]">CPF</p>
              <h2 className="mt-1 text-xl font-bold text-[#173A40]">{formatCpf(items[0]?.cpf ?? null)}</h2>
            </div>
            <div className="space-y-3">
              {items.map((item) => {
                const responseId = item.response_id as string;
                const storedV2 = generatedV2ByResponse.get(responseId);
                const storedA3 = generatedA3ByResponse.get(responseId);
                const storedHistorical = generatedHistoricalByResponse.get(responseId);
                const canGenerateCurrent=measuredByResponse.get(responseId)===true;
                const hasDownload=!!storedV2||!!storedHistorical;
                const noLicense = !hasDownload && licenseSummary.individualReport.available <= 0;
                const blockedCurrent=!hasDownload&&!canGenerateCurrent;
                const isHistoricalDownload=!storedV2&&!!storedHistorical;
                return (
                  <div key={item.id} className="grid gap-4 rounded-2xl border border-slate-200 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00838F]">{item.code}</p>
                      <h3 className="mt-1 text-lg font-bold text-[#173A40]">{item.participant_name}</h3>
                      <p className="mt-1 text-sm text-slate-500">{hasDownload ? "Relatório Lifenergy disponível para download" :
                          blockedCurrent ? "Esta aplicação não possui registros temporais compatíveis para gerar o relatório." :
                          "Relatório Lifenergy disponível para geração"}</p>
                    </div>
                    <div className="flex flex-wrap items-start gap-3">
                      <GenerateReportButton
                        responseId={responseId}
                        modelVersion={isHistoricalDownload ? "legacy" : "v2"}
                        label={hasDownload ? "Baixar Relatório Lifenergy" : "Gerar Relatório Lifenergy"}
                        disabledReason={blockedCurrent ? "Esta aplicação é anterior à medição necessária para gerar o relatório. Consulte o suporte." :
                          noLicense ? "Sem licenças disponíveis para gerar o relatório." : null}
                      />
                      <GenerateReportButton
                        responseId={responseId}
                        modelVersion="a3"
                        label={storedA3 ? "Baixar Relatório Executivo Lifenergy" : "Gerar Relatório Executivo Lifenergy"}
                        disabledReason={!storedV2 ? (storedHistorical ?
                          "O relatório executivo exige registros de aplicação compatíveis com a medição atual." :
                          "Gere primeiro o Relatório Lifenergy.") : null}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
