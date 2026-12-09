/**
 * Lifenergy Digital — Etapa 2C.1 — conferência supervisionada (Sandbox).
 * Página SOMENTE LEITURA. Sem escrita, aprovação, IA ou cálculo/relatório V2.
 * Controle de autorização e segregação feito no servidor antes de consultar dados pessoais.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabaseServer";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { auditMeasuredTiming } from "@/services/mathV2/realTimingAudit";
import type { FractalTimingRow } from "@/services/mathV2/realTimingAudit";
import { resolveAppliedFractal } from "@/services/mathV2/matrixAdapter";
import { LIFENERGY_FRACTAL_MATRIX } from "@/services/fractals/lifenergyFractalMatrix";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ response_id?: string | string[] }>;
};
type ResponseSummary = {
  id: string;
  organization_id: string;
  journey_id: string;
  application_date: string;
  created_at: string;
};
type FractalData = FractalTimingRow & {
  presented_activity: string;
  response_1: string;
  response_2: string;
  response_3: string;
  justification_1: string;
  justification_2: string;
  justification_3: string;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

function seconds(ms: number | null) {
  return typeof ms === "number" && Number.isInteger(ms) && ms > 0
    ? `${(ms / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} s`
    : "Não disponível";
}

function getPointTitle(pointId: string | null): string {
  if (!pointId) return "Ponto não identificado";
  for (const vortex of LIFENERGY_FRACTAL_MATRIX) {
    const p = vortex.connectionPoints.find((candidate) => candidate.id === pointId);
    if (p) return p.title.trim();
  }
  return "Ponto não encontrado na matriz";
}

export default async function CodificacaoV2Page({ searchParams }: PageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, organization_id")
    .eq("auth_user_id", user.id)
    .single();

  if (profileError || !profile ||
    !["super_admin", "organization_admin"].includes(profile.role) ||
    (profile.role !== "super_admin" && !profile.organization_id)) {
    redirect("/painel");
  }

  // A consulta é exclusivamente server-side. Service role nunca chega ao navegador.
  const admin = createAdminClient();
  let query = admin
    .from("journey_responses")
    .select("id, organization_id, journey_id, application_date, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (profile.role !== "super_admin") {
    query = query.eq("organization_id", profile.organization_id!);
  }
  const { data: summaries, error: listError } = await query;
  if (listError) throw new Error("Não foi possível consultar as aplicações autorizadas.");
  const applications = (summaries ?? []) as ResponseSummary[];

  // Um UUID fornecido pela URL jamais autoriza acesso sozinho.
  // Só se abre uma aplicação que conste na lista já filtrada pela organização do usuário.
  const params = await searchParams;
  const requested = Array.isArray(params?.response_id) ? params.response_id[0] : params?.response_id;
  const selected = applications.find((item) => item.id === requested) ?? null;

  const journeyIds = Array.from(new Set(applications.map((r) => r.journey_id)));
  const journeyLabels = new Map<string, string>();
  if (journeyIds.length > 0) {
    const { data: journeys, error: journeyError } = await admin
      .from("journeys")
      .select("id, code")
      .in("id", journeyIds);
    if (journeyError) throw new Error("Não foi possível recuperar os códigos de aplicação.");
    for (const row of journeys ?? []) journeyLabels.set(row.id, row.code);
  }

  let fractals: FractalData[] = [];
  if (selected) {
    const { data, error } = await admin
      .from("journey_response_fractals")
      .select("position, vortex, connection_point, fractal_code, presented_activity, response_1, response_2, response_3, justification_1, justification_2, justification_3, hierarchy_1, hierarchy_2, hierarchy_3, response_1_duration_ms, response_2_duration_ms, response_3_duration_ms, timing_capture_version, response_timing_metadata")
      .eq("journey_response_id", selected.id)
      .order("position", { ascending: true });
    if (error) throw new Error("Não foi possível recuperar os fractais desta aplicação.");
    fractals = (data ?? []) as FractalData[];
  }

  const audit = selected ? auditMeasuredTiming(fractals) : null;
  const measuredCount = fractals.reduce((total, r) => total +
    [r.response_1_duration_ms, r.response_2_duration_ms, r.response_3_duration_ms]
      .filter((value) => typeof value === "number" && value > 0).length, 0);

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-[#173A40] sm:text-3xl">Codificação Lifenergy V2</h1>
        <p className="max-w-3xl text-sm leading-6 text-slate-600">
          Etapa 2C.1 — conferência de respostas, hierarquias e tempos reais.
          Ambiente experimental: ainda não é possível codificar, aprovar ou gerar relatórios V2 nesta tela.
        </p>
        <p className="text-xs font-medium text-[#00838F]">
          Acesso restrito a administradores autorizados. A consulta respeita o vínculo com a empresa.
        </p>
      </header>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(230px,320px)_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-lg font-bold text-[#173A40]">Aplicações recentes</h2>
          <p className="mb-4 text-xs text-slate-500">Últimas {applications.length} aplicações autorizadas (limite de 100).</p>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-600">Nenhuma aplicação disponível para esta empresa.</p>
          ) : (
            <nav aria-label="Selecionar aplicação para conferência" className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
              {applications.map((item) => (
                <Link
                  key={item.id}
                  href={`/painel/codificacao-v2?response_id=${encodeURIComponent(item.id)}`}
                  className={`block min-w-0 rounded-xl border p-3 text-sm transition hover:border-[#00838F] ${selected?.id === item.id ? "border-[#00838F] bg-[#EEF5F5]" : "border-slate-200 bg-white"}`}
                >
                  <span className="block break-all font-semibold text-[#173A40]">
                    {journeyLabels.get(item.journey_id) ?? "Aplicação sem código"}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">Data: {formatDate(item.application_date)}</span>
                </Link>
              ))}
            </nav>
          )}
        </aside>

        <section className="min-w-0 space-y-5" aria-label="Conferência metodológica">
          {!selected ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Selecione uma aplicação autorizada para consultar seus fractais e respostas.
            </div>
          ) : (
            <>
              <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#00838F]">Aplicação em conferência</p>
                    <h2 className="mt-1 break-all text-lg font-bold text-[#173A40]">
                      {journeyLabels.get(selected.journey_id) ?? "Sem código"}
                    </h2>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${audit?.canAnalyzeMeasuredTiming ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {audit?.canAnalyzeMeasuredTiming ? "Tempos auditados" : "Auditoria temporal pendente"}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <p><strong>Fractais:</strong> {fractals.length}</p>
                  <p><strong>Tempos registrados:</strong> {measuredCount}/{fractals.length * 3}</p>
                  <p><strong>Mediana:</strong> {audit?.referenceSeconds != null ? `${audit.referenceSeconds.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} s` : "Indisponível"}</p>
                </div>
                <p className="mt-4 text-xs leading-5 text-slate-600">
                  Dados experimentais. A leitura instrumental não equivale à codificação qualitativa validada.
                  Nenhum indicador comportamental final é liberado por esta tela.
                </p>
                {audit && audit.issues.length > 0 && (
                  <details className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                    <summary className="cursor-pointer font-semibold">Ocorrências da auditoria ({audit.issues.length})</summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {audit.issues.slice(0, 20).map((issue, i) => (
                        <li key={`${issue.code}-${i}`}>{issue.position == null ? "Aplicação" : `Fractal ${issue.position}`}: {issue.detail}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>

              {fractals.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
                  Nenhum fractal estruturado encontrado nesta aplicação.
                </div>
              ) : fractals.map((row) => {
                let catalogValid = false;
                try {
                  resolveAppliedFractal(row.vortex ?? "", row.connection_point ?? "", row.fractal_code ?? "");
                  catalogValid = true;
                } catch {
                  // O catálogo só é confirmado quando o código realmente existe na matriz.
                }
                const responses = [
                  { order: 1, text: row.response_1, justification: row.justification_1, hierarchy: row.hierarchy_1, ms: row.response_1_duration_ms },
                  { order: 2, text: row.response_2, justification: row.justification_2, hierarchy: row.hierarchy_2, ms: row.response_2_duration_ms },
                  { order: 3, text: row.response_3, justification: row.justification_3, hierarchy: row.hierarchy_3, ms: row.response_3_duration_ms },
                ];
                return (
                  <article key={`${row.position}-${row.fractal_code ?? "sem-codigo"}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <h3 className="text-lg font-bold text-[#173A40]">Fractal {row.position} — {getPointTitle(row.connection_point)}</h3>
                    <p className="mt-1 break-all text-xs text-slate-500">{row.fractal_code ?? "Código ausente"} · {catalogValid ? "Catálogo confirmado" : "Catálogo não confirmado"}</p>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{row.presented_activity}</p>
                    <div className="mt-4 space-y-3">
                      {responses.map((response) => (
                        <div key={response.order} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#173A40]">
                            <span>Resposta {response.order} · Hierarquia {response.hierarchy}</span>
                            <span>Tempo: {seconds(response.ms)}</span>
                          </div>
                          <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-800">{response.text}</p>
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600"><strong>Justificativa:</strong> {response.justification}</p>
                          <p className="mt-3 text-xs font-medium text-amber-800">Ponto principal/secundário: aguardando codificação supervisionada</p>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
