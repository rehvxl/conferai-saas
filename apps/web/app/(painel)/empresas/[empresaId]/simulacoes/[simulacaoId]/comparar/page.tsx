import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { CompararSimulacao } from "../../../../../../../componentes/telas/simulacao-comparar";
import { apiIntegrada } from "../../../../../../../dominio/api";
import { obterSimulacao, refazerComVersaoVigente } from "../../../../../../../dominio/fonte";
import { contextoDaSimulacao } from "../../../../../../../dominio/simulacao-contexto";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { um } from "../../../../../../../prototipo/params";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Refazer Simulação");

// Nos protótipos compara com a Versão vigente no momento da abertura (5.2, S5). Com a API, refazer grava uma
// Simulação (e consome o limite do Plano): a tela pede para refazer e, feito, abre com `?refeita=`.
export default async function Comparar({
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
  const [original, contexto] = await Promise.all([
    obterSimulacao(empresaId, simulacaoId),
    contextoDaSimulacao(),
  ]);
  if (!original) notFound();
  const refeitaId = um(query.refeita);
  const refeita = integrada
    ? refeitaId
      ? await obterSimulacao(empresaId, refeitaId)
      : undefined
    : await refazerComVersaoVigente(original);
  // Só se compara com uma Simulação que realmente refaz esta.
  if (refeitaId && refeita?.originalId !== original.id) notFound();
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/simulacoes/${simulacaoId}/comparar`}
          params={query}
          estados={["completo", "carregando", "erro", "desatualizadas"]}
        />
      )}
      <CompararSimulacao
        original={original}
        refeita={refeita ?? undefined}
        empresa={empresa}
        versaoVigente={contexto.versaoVigente}
        estado={integrada ? "completo" : simulado(query)}
        integrado={integrada}
        uso={contexto.uso}
        sincronizacao={contexto.sincronizacao}
      />
    </>
  );
}
