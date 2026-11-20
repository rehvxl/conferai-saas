import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { CompararSimulacao } from "../../../../../../../componentes/telas/simulacao-comparar";
import { obterSimulacao, refazerComVersaoVigente } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Refazer Simulação");

// Compara com a Versão vigente no momento da abertura (5.2, S5).
export default async function Comparar({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; simulacaoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, simulacaoId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const original = await obterSimulacao(empresaId, simulacaoId);
  if (!original) notFound();
  const refeita = await refazerComVersaoVigente(original);
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/simulacoes/${simulacaoId}/comparar`}
        params={query}
        estados={["completo", "carregando", "erro", "desatualizadas"]}
      />
      <CompararSimulacao
        original={original}
        refeita={refeita}
        empresa={empresa}
        versaoVigente={versaoVigente}
        estado={simulado(query)}
      />
    </>
  );
}
