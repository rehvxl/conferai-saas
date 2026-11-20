import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaDados } from "../../../../componentes/telas/conta";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { obterConta } from "../../../../dominio/fonte";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Dados e privacidade" };

export default async function Dados({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/conta/dados"
        params={params}
        estados={["completo", "carregando", "erro"]}
      />
      <CabecalhoPagina titulo="Dados e privacidade" />
      <TelaDados conta={await obterConta()} estado={simulado(params)} />
    </div>
  );
}
