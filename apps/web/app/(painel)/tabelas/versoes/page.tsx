import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { ListaDeVersoes } from "../../../../componentes/telas/tabela-codigo";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { listarVersoes } from "../../../../dominio/fonte";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Versões das tabelas" };

export default async function Versoes({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/tabelas/versoes"
        params={query}
        estados={[
          "completo",
          "carregando",
          "vazio",
          "erro",
          { valor: "limite", rotulo: "Plano Gratuito" },
          "desatualizadas",
        ]}
      />
      <CabecalhoPagina
        titulo="Versões das tabelas"
        descricao="Cada Versão é um retrato datado das tabelas oficiais. Todo resultado registra a Versão que o gerou."
      />
      <ListaDeVersoes versoes={await listarVersoes()} estado={simulado(query)} />
    </div>
  );
}
