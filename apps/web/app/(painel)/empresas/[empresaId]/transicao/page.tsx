import { ControlesPrototipo } from "../../../../../componentes/painel/controles-prototipo";
import { CenariosDaEmpresa } from "../../../../../componentes/telas/transicao-cenarios";
import { listarCenarios, projetarCenario } from "../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../prototipo/contexto";
import { simulado } from "../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Transição");

export default async function Transicao({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const cenarios = await listarCenarios(empresaId);
  const linhas = await Promise.all(
    cenarios.map(async (cenario) => ({ cenario, transicao: await projetarCenario(cenario) })),
  );
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/transicao`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"]}
      />
      <CenariosDaEmpresa
        empresa={empresa}
        linhas={linhas}
        estado={simulado(query)}
        versaoVigente={versaoVigente}
      />
    </>
  );
}
