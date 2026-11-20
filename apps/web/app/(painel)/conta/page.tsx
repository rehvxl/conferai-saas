import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { TelaConta } from "../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { obterConta } from "../../../dominio/fonte";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Conta" };

export default async function PaginaConta({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const conta = await obterConta();
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/conta"
        params={params}
        estados={["completo", "carregando", "erro"]}
      />
      <CabecalhoPagina titulo="Conta" />
      <TelaConta conta={conta} estado={simulado(params)} />
    </div>
  );
}
