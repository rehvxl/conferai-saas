import type { Metadata } from "next";
import { ControlesPrototipo } from "../../../componentes/painel/controles-prototipo";
import { FormularioDeSimulacao } from "../../../componentes/telas/simulacao-nova";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { listarEmpresasRecentes, listarVersoes, obterSimulacao } from "../../../dominio/fonte";
import { simulado } from "../../../prototipo/simulado";

export const metadata: Metadata = { title: "Simulação avulsa" };

const estados = [
  "completo",
  "carregando",
  "erro",
  "limite",
  "desatualizadas",
  { valor: "erro-motor", rotulo: "Erro do motor" },
];

export default async function SimulacaoAvulsa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const [empresas, versoes, resultado] = await Promise.all([
    listarEmpresasRecentes(),
    listarVersoes(),
    obterSimulacao(undefined, "avulsa"),
  ]);
  const vigente = versoes.find((v) => v.vigente) ?? (versoes[0] as (typeof versoes)[number]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo base="/simulacao" params={query} estados={estados} />
      <CabecalhoPagina
        titulo="Simulação avulsa"
        descricao="Simule sem Empresa atendida, digitando os códigos à mão. Depois, salve numa Empresa atendida."
      />
      <FormularioDeSimulacao
        itens={[]}
        preSelecionados={[]}
        versaoVigente={vigente}
        estado={simulado(
          query,
          estados.map((e) => (typeof e === "string" ? e : e.valor)),
        )}
        empresas={empresas}
        semClassificacao={0}
        resultadoAvulso={resultado ?? undefined}
      />
    </div>
  );
}
