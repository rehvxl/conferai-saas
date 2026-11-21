import { notFound } from "next/navigation";
import { ControlesPrototipo } from "../../../../../../../componentes/painel/controles-prototipo";
import { ResultadoDaImportacao } from "../../../../../../../componentes/telas/importacao";
import { CabecalhoPagina } from "../../../../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada, ErroDaApi } from "../../../../../../../dominio/api";
import { obterImportacao } from "../../../../../../../dominio/fonte";
import type { ImportacaoDeItens } from "../../../../../../../dominio/tipos";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../../prototipo/contexto";
import { inteiro } from "../../../../../../../prototipo/params";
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
  const integrada = apiIntegrada();
  let estado = integrada ? "completo" : simulado(query);
  let importacao: ImportacaoDeItens | null = null;
  try {
    importacao = await obterImportacao(importacaoId, empresaId, { pagina: inteiro(query.pagina) });
  } catch (erro) {
    // Com a API, a falha dela é o estado de erro da tela; sem ela os dados são locais e não falham.
    if (!(erro instanceof ErroDaApi)) throw erro;
    estado = "erro";
    importacao = {
      id: importacaoId,
      empresaId,
      arquivo: "",
      lidas: 0,
      aceitas: 0,
      aceitasSemClassificacao: 0,
      rejeitadas: [],
    };
  }
  if (!importacao || importacao.empresaId !== empresaId) notFound();
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/itens/importar/${importacaoId}`}
          params={query}
          estados={["completo", "carregando", "vazio", "erro", "limite"]}
        />
      )}
      <CabecalhoPagina
        titulo="Resultado da importação"
        descricao="O resultado fica guardado neste endereço."
      />
      <ResultadoDaImportacao
        importacao={importacao}
        empresa={empresa}
        params={query}
        estado={estado}
      />
    </>
  );
}
