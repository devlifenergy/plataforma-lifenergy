import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";
import {
  LIFENERGY_PARTICIPATION_TERMS_VERSION,
  LIFENERGY_PRIVACY_POLICY_VERSION,
} from "@/lib/legal";
import { logAuditEvent } from "@/services/audit/auditLog";

function getTokenFromReferer(request: Request) {
  const referer = request.headers.get("referer");
  if (!referer) return "";

  const url = new URL(referer);
  const parts = url.pathname.split("/");

  return parts[2] || "";
}

function normalizeDateForDatabase(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return trimmed || null;

  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

function normalizeTimeForDatabase(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return trimmed || null;

  const [, hour, minute, second = "00"] = match;
  return `${hour.padStart(2, "0")}:${minute}:${second}`;
}

function parseFractalsJson(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function clean(value: unknown) {
  return String(value ?? "").trim();
}

function toHierarchy(value: unknown) {
  const number = Number(value);
  return [1, 2, 3].includes(number) ? number : 0;
}

function asUuidOrNull(value: unknown) {
  const text = clean(value);
  return text || null;
}

type FractalPayload = {
  // LIFENERGY_MATH_V2_TIMING_STAGE1
  response_1_duration_ms?: unknown;
  response_2_duration_ms?: unknown;
  response_3_duration_ms?: unknown;
  timing_capture_version?: string;
  response_timing_metadata?: unknown;

  fractal_id?: string;
  position?: number | string;
  vortex?: string;
  connection_point?: string;
  fractal_code?: string;
  presented_activity?: string;
  copied_activity?: string;
  response_1?: string;
  hierarchy_1?: number | string;
  justification_1?: string;
  response_2?: string;
  hierarchy_2?: number | string;
  justification_2?: string;
  response_3?: string;
  hierarchy_3?: number | string;
  justification_3?: string;
  final_feeling?: string;
};

// LIFENERGY_MATH_V2_TIMING_STAGE1
function validDurationMs(value:unknown): number | null {
  const n=Number(value);
  return Number.isInteger(n) && n>=1 && n<=86400000 ? n:null;
}
function safeTimingMetadata(value:unknown): Record<string,unknown> | null {
  if(value===null || typeof value!=='object' || Array.isArray(value))return null;
  const raw=value as Record<string,unknown>;
  const allowed=(o:unknown)=>{
    if(o===null||typeof o!=='object'||Array.isArray(o))return null;
    const v=o as Record<string,unknown>;
    return {first_input_at:typeof v.first_input_at==='string'?v.first_input_at.slice(0,30):null,
      last_input_at:typeof v.last_input_at==='string'?v.last_input_at.slice(0,30):null,
      input_count:Number.isInteger(v.input_count)&&Number(v.input_count)>=0&&Number(v.input_count)<100000?Number(v.input_count):null,
      interrupted:Boolean(v.interrupted)};
  };
  return {first:allowed(raw.first),second:allowed(raw.second),third:allowed(raw.third),capture:'client_focus_time'};
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const supabase = createAdminClient();

  const tokenFromForm = String(formData.get("token") || "").trim();
  const token = tokenFromForm || getTokenFromReferer(request);

  if (!token) {
    return NextResponse.json({ error: "Token não enviado." }, { status: 400 });
  }

  const fractals = parseFractalsJson(formData.get("fractals_json")) as FractalPayload[];

  if (fractals.length < 1 || fractals.length > 3) {
    return NextResponse.json(
      { error: "Informe de 1 a 3 fractais.", token },
      { status: 400 }
    );
  }

  const legalAccepted = clean(formData.get("legal_acceptance")) === "on";
  if (!legalAccepted) {
    return NextResponse.json(
      { error: "É necessário declarar ciência sobre o uso dos dados para concluir a aplicação.", token },
      { status: 400 }
    );
  }

  const acceptedAt = new Date().toISOString();
  const privacyPolicyVersion =
    clean(formData.get("privacy_policy_version")) || LIFENERGY_PRIVACY_POLICY_VERSION;
  const termsVersion = clean(formData.get("terms_version")) || LIFENERGY_PARTICIPATION_TERMS_VERSION;

  const { data: journey, error: journeyError } = await supabase
    .from("journeys")
    .select("id, token, status, organization_id, code, participant_name, participant_email")
    .eq("token", token)
    .single();

  if (journeyError || !journey?.id) {
    return NextResponse.json(
      { error: journeyError?.message ?? "Link não encontrado.", token },
      { status: 400 }
    );
  }

  if (journey.status === "completed" || journey.status === "exported") {
    return NextResponse.json(
      { error: "Este link já foi utilizado e não aceita novas respostas.", token },
      { status: 400 }
    );
  }

  const first = fractals[0];

  const { data: response, error: responseError } = await supabase
    .from("journey_responses")
    .insert({
      journey_id: journey.id,
      organization_id: journey.organization_id,
      privacy_accepted_at: acceptedAt,
      privacy_policy_version: privacyPolicyVersion,
      terms_accepted_at: acceptedAt,
      terms_version: termsVersion,
      application_date: normalizeDateForDatabase(String(formData.get("application_date") || "")),
      initial_time: normalizeTimeForDatabase(String(formData.get("initial_time") || "")),
      full_name: String(formData.get("nome") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      naturalidade: String(formData.get("naturalidade") || "").trim(),
      cpf: String(formData.get("cpf") || "").trim(),
      birth_date: normalizeDateForDatabase(String(formData.get("data_nascimento") || "")),
      participation_objective: String(formData.get("objetivo") || "").trim(),
      application_type: String(formData.get("tipo_aplicacao") || "").trim(),
      applicator_name: String(formData.get("nome_aplicador") || "").trim(),
      activity_choice: String(formData.get("escolha_atividade") || "").trim(),
      behavior_fractal: clean(first.copied_activity),
      response_1: clean(first.response_1),
      hierarchy_1: toHierarchy(first.hierarchy_1),
      justification_1: clean(first.justification_1),
      response_2: clean(first.response_2),
      hierarchy_2: toHierarchy(first.hierarchy_2),
      justification_2: clean(first.justification_2),
      response_3: clean(first.response_3),
      hierarchy_3: toHierarchy(first.hierarchy_3),
      justification_3: clean(first.justification_3),
      final_feeling: clean(first.final_feeling),
    })
    .select("id")
    .single();

  if (responseError || !response?.id) {
    return NextResponse.json(
      { error: responseError?.message ?? "Não foi possível salvar a avaliação.", token },
      { status: 400 }
    );
  }

  const responseFractals = fractals
    .map((item, index) => {
      const position = Number(item.position || index + 1);

      return {
        journey_response_id: response.id,
        journey_fractal_id: asUuidOrNull(item.fractal_id),
        position,
        vortex: clean(item.vortex),
        connection_point: clean(item.connection_point),
        fractal_code: clean(item.fractal_code),
        presented_activity: clean(item.presented_activity),
        copied_activity: clean(item.copied_activity),
        response_1: clean(item.response_1),
        hierarchy_1: toHierarchy(item.hierarchy_1),
        justification_1: clean(item.justification_1),
        response_2: clean(item.response_2),
        hierarchy_2: toHierarchy(item.hierarchy_2),
        justification_2: clean(item.justification_2),
        response_3: clean(item.response_3),
        hierarchy_3: toHierarchy(item.hierarchy_3),
        justification_3: clean(item.justification_3),
        response_1_duration_ms: item.timing_capture_version === 'focus_elapsed_v1' ? validDurationMs(item.response_1_duration_ms) : null,
        response_2_duration_ms: item.timing_capture_version === 'focus_elapsed_v1' ? validDurationMs(item.response_2_duration_ms) : null,
        response_3_duration_ms: item.timing_capture_version === 'focus_elapsed_v1' ? validDurationMs(item.response_3_duration_ms) : null,
        timing_capture_version: item.timing_capture_version === 'focus_elapsed_v1' ? 'focus_elapsed_v1' : null,
        response_timing_metadata: item.timing_capture_version === 'focus_elapsed_v1' ? safeTimingMetadata(item.response_timing_metadata) : null,
        final_feeling: clean(item.final_feeling),
      };
    })
    .filter((item) => item.position >= 1 && item.position <= 3);

  const { error: fractalsError } = await supabase
    .from("journey_response_fractals")
    .insert(responseFractals);

  if (fractalsError) {
    await supabase.from("journey_responses").delete().eq("id", response.id);

    return NextResponse.json(
      { error: fractalsError.message, token },
      { status: 400 }
    );
  }

  const { error: updateError } = await supabase
    .from("journeys")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", journey.id);

  if (updateError) {
    await supabase.from("journey_responses").delete().eq("id", response.id);

    return NextResponse.json(
      { error: updateError.message, token },
      { status: 400 }
    );
  }

  await logAuditEvent({
    action: "public_form.completed",
    organizationId: journey.organization_id,
    entityType: "journey_response",
    entityId: response.id,
    description: `Formulário público concluído por ${String(formData.get("nome") || "").trim()}.`,
    metadata: {
      journey_id: journey.id,
      journey_code: (journey as any).code,
      participant_name: String(formData.get("nome") || "").trim(),
      participant_email: String(formData.get("email") || "").trim(),
      fractal_count: responseFractals.length,
      privacy_policy_version: privacyPolicyVersion,
      terms_version: termsVersion,
    },
  });

  return NextResponse.redirect(new URL(`/r/${token}/concluido`, request.url), 303);
}
