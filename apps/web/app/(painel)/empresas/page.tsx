import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { TelaEmpresas } from "../../../componentes/telas/empresas";
import { listarEmpresas } from "../../../dominio/fonte";
import { inteiro, um } from "../../../prototipo/params";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Empresas atendidas" };

export default async function Empresas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const ordem = um(params.ordem);
  const pagina = await listarEmpresas({
    q: um(params.q),
    situacao: params.situacao === "arquivadas" ? "arquivadas" : "ativas",
    regime: um(params.regime),
    ordem: ordem === "regime" || ordem === "pendencias" ? ordem : "razao",
    pagina: inteiro(params.pagina),
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base="/empresas"
        params={params}
        estados={["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"]}
      />
      <TelaEmpresas
        pagina={pagina}
        params={params}
        estado={simulado(params)}
        regimes={["Lucro Presumido", "Lucro Real", "Simples Nacional"]}
      />
    </div>
  );
}
