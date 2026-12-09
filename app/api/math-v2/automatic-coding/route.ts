import { NextResponse } from "next/server";

/** Endpoint experimental antigo desativado: não acessa dados, IA ou banco. */
export async function POST() {
  return NextResponse.json({ error: "Use Gerar relatório V2 no painel Relatório Lifenergy." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
