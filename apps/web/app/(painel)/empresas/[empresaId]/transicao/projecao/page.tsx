import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { ProjecaoDaEmpresaTela } from "../../../../../../componentes/telas/transicao-projecao";
import { obterProjecaoDaEmpresa } from "../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Projeção da Empresa");

export default async function Projecao({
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
        base={`/empresas/${empresaId}/transicao/projecao`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "desatualizadas"]}
      />
      <ProjecaoDaEmpresaTela
        empresa={empresa}
        projecao={await obterProjecaoDaEmpresa(empresaId)}
        estado={simulado(query)}
        totalItens={empresa.totalItens}
      />
    </>
  );
}
