import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { ResultadoDaSimulacao } from "../../../../../../componentes/telas/simulacao-resultado";
import { obterSimulacao } from "../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { um } from "../../../../../../prototipo/params";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Simulação");

export default async function Simulacao({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; simulacaoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, simulacaoId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const simulacao = await obterSimulacao(empresaId, simulacaoId);
  if (!simulacao) notFound();
  const base = `/empresas/${empresaId}/simulacoes/${simulacao.id}`;
  return (
    <>
      <ControlesPrototipo
        base={base}
        params={query}
        estados={[
          "completo",
          "carregando",
          { valor: "erro", rotulo: "Erro do motor" },
          "desatualizadas",
        ]}
      />
      <ResultadoDaSimulacao
        simulacao={simulacao}
        empresa={empresa}
        versaoVigente={versaoVigente}
        visao={um(query.visao) === "memoria" ? "memoria" : "resultado"}
        estado={simulado(query)}
        hrefBase={base}
      />
    </>
  );
}
