import { redirect } from "next/navigation";

/** Entrada antiga desativada. Use exclusivamente o painel autenticado de relatórios. */
export default function RedirectToRelatorios() {
  redirect("/painel/relatorio-relacional");
}
