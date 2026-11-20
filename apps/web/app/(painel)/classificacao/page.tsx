import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { ClassificacaoAvulsa } from "../../../componentes/telas/classificacao-avulsa";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { listarEmpresasRecentes, listarVersoes } from "../../../dominio/fonte";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Classificação avulsa" };

const estados = [
  "completo",
  "carregando",
  "erro",
  "limite",
  { valor: "gasto-ia", rotulo: "Limite de gasto de IA" },
  "desatualizadas",
];

export default async function Avulsa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const [empresas, versoes] = await Promise.all([listarEmpresasRecentes(), listarVersoes()]);
  const vigente = versoes.find((v) => v.vigente) ?? (versoes[0] as (typeof versoes)[number]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo base="/classificacao" params={query} estados={estados} />
      <CabecalhoPagina
        titulo="Classificação avulsa"
        descricao="Experimente uma Classificação sem cadastrar Item. Depois, salve como Item de uma Empresa atendida."
      />
      <ClassificacaoAvulsa
        empresas={empresas}
        versaoVigente={vigente}
        estado={simulado(
          query,
          estados.map((e) => (typeof e === "string" ? e : e.valor)),
        )}
      />
    </div>
  );
}
