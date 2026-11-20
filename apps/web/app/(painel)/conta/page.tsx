import type { Metadata } from "next";
import { TelaConta } from "../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { exigirContaDoPainel, obterProvedores } from "../../../dominio/sessao";

export const metadata: Metadata = { title: "Conta" };

export default async function PaginaConta() {
  const [conta, provedores] = await Promise.all([exigirContaDoPainel(), obterProvedores()]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <CabecalhoPagina titulo="Conta" />
      <TelaConta conta={conta} googleDisponivel={provedores.google} />
    </div>
  );
}
