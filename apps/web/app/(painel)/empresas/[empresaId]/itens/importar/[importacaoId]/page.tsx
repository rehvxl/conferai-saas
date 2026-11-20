import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { ResultadoDaImportacao } from "../../../../../../../componentes/telas/importacao";
import { CabecalhoPagina } from "../../../../../../../componentes/ui/cabecalho-pagina";
import { obterImportacao } from "../../../../../../../dominio/fonte";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Resultado da importação");

export default async function ResultadoImportacao({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string; importacaoId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId, importacaoId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const importacao = await obterImportacao(importacaoId);
  if (!importacao || importacao.empresaId !== empresaId) notFound();
  return (
    <>
      <ControlesPrototipo
        base={`/empresas/${empresaId}/itens/importar/${importacaoId}`}
        params={query}
        estados={["completo", "carregando", "vazio", "erro", "limite"]}
      />
      <CabecalhoPagina
        titulo="Resultado da importação"
        descricao="O resultado fica guardado neste endereço."
      />
      <ResultadoDaImportacao
        importacao={importacao}
        empresa={empresa}
        params={query}
        estado={simulado(query)}
      />
    </>
  );
}
