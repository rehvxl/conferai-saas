import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { IndiceDeTabelas } from "../../../componentes/telas/tabelas";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { listarTabelas, listarVersoes } from "../../../dominio/fonte";
import { simulado } from "../../../prototipo/simulado";
import { versaoVigenteDe } from "../../../prototipo/tabelas";

export const metadata: Metadata = { title: "Tabelas" };

export default async function Tabelas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const [tabelas, versoes] = await Promise.all([listarTabelas(), listarVersoes()]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/tabelas"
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
        titulo="Tabelas oficiais"
        descricao="NCM, NBS, CST, cClassTrib, alíquotas e fundamentação legal, em Versões datadas."
      />
      <IndiceDeTabelas
        tabelas={tabelas}
        vigente={versaoVigenteDe(versoes)}
        estado={simulado(query)}
      />
    </div>
  );
}
