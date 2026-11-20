import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { RelatorioDaProjecao } from "../../../../../../../componentes/telas/relatorios";
import { dataDeHoje, obterConta, obterProjecaoDaEmpresa } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Relatório da Projeção");

export default async function RelatorioDaProjecaoPagina({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/transicao/projecao/relatorio`}
        params={query}
        estados={["completo", "carregando", "erro"]}
      />
      <RelatorioDaProjecao
        conta={await obterConta()}
        empresa={empresa}
        projecao={await obterProjecaoDaEmpresa(empresaId)}
        geradoEm={await dataDeHoje()}
        estado={simulado(query)}
        voltar={{
          href: `/empresas/${empresaId}/transicao/projecao`,
          rotulo: "Voltar à Projeção",
        }}
      />
    </>
  );
}
