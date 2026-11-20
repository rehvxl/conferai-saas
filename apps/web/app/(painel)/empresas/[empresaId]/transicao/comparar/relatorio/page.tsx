import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { RelatorioDeCenarios } from "../../../../../../../componentes/telas/relatorios";
import {
  dataDeHoje,
  listarCenarios,
  obterConta,
  projetarCenario,
} from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { lista } from "../../../../../../../prototipo/params";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Relatório da comparação");

export default async function RelatorioDaComparacao({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa, versaoVigente } = await contextoDaEmpresa(empresaId);
  const todos = await listarCenarios(empresaId);
  const escolhidos = lista(query.ids)
    .map((id) => todos.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .slice(0, 3);
  const cenarios = await Promise.all(
    escolhidos.map(async (cenario) => ({ cenario, transicao: await projetarCenario(cenario) })),
  );
  const ids = escolhidos.map((c) => c.id).join(",");
  const voltar = {
    href: `/empresas/${empresaId}/transicao/comparar?ids=${ids}`,
    rotulo: "Voltar à comparação",
  };
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/transicao/comparar/relatorio`}
        params={query}
        estados={["completo", "carregando", "erro"]}
      />
      <RelatorioDeCenarios
        conta={await obterConta()}
        empresa={empresa}
        cenarios={cenarios}
        versao={versaoVigente}
        geradoEm={await dataDeHoje()}
        estado={simulado(query)}
        voltar={voltar}
      />
    </>
  );
}
