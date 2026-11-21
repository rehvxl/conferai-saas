import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { ResultadoDaSimulacao } from "../../../../../../componentes/telas/simulacao-resultado";
import { apiIntegrada } from "../../../../../../dominio/api";
import { obterCargaAtualDaSimulacao, obterSimulacao } from "../../../../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../../../../dominio/simulacao-contexto";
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
  const { empresa } = await contextoDaEmpresa(empresaId);
  const integrada = apiIntegrada();
  // A falha da API aqui cai no `error.tsx` desta seção (estado de erro com "Tentar de novo").
  const [simulacao, contexto] = await Promise.all([
    obterSimulacao(empresaId, simulacaoId),
    contextoDaSimulacao(),
  ]);
  if (!simulacao) notFound();
  const cargaAtual = await obterCargaAtualDaSimulacao(simulacao);
  const base = `/empresas/${empresaId}/simulacoes/${simulacao.id}`;
  return (
    <>
      {!integrada && (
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
      )}
      <ResultadoDaSimulacao
        simulacao={simulacao}
        empresa={empresa}
        versaoVigente={contexto.versaoVigente}
        visao={
          um(query.visao) === "memoria"
            ? "memoria"
            : um(query.visao) === "transicao"
              ? "transicao"
              : "resultado"
        }
        cargaAtual={cargaAtual}
        estado={integrada ? "completo" : simulado(query)}
        hrefBase={base}
        integrado={integrada}
        sincronizacao={contexto.sincronizacao}
      />
    </>
  );
}
