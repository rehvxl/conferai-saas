import Link from "next/link";
import { ControlesPrototipo } from "../../../../../../componentes/painel/controles-prototipo";
import { ImportarPlanilha } from "../../../../../../componentes/telas/importacao";
import { CabecalhoPagina } from "../../../../../../componentes/ui/cabecalho-pagina";
import { apiIntegrada } from "../../../../../../dominio/api";
import { contextoDaEmpresa, tituloDaEmpresa } from "../../../../../../prototipo/contexto";
import { simulado } from "../../../../../../prototipo/simulado";

export const generateMetadata = tituloDaEmpresa("Importar planilha");

export default async function Importar({
  params,
  searchParams,
}: {
  params: Promise<{ empresaId: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { empresaId } = await params;
  const query = await searchParams;
  const { empresa } = await contextoDaEmpresa(empresaId);
  const integrada = apiIntegrada();
  return (
    <>
      {!integrada && (
        <ControlesPrototipo
          base={`/empresas/${empresaId}/itens/importar`}
          params={query}
          estados={[
            "completo",
            { valor: "erro", rotulo: "Arquivo inválido" },
            { valor: "carregando", rotulo: "Importando" },
          ]}
        />
      )}
      <CabecalhoPagina
        titulo="Importar planilha"
        descricao="Traga os Itens do catálogo de uma planilha CSV ou XLSX."
      />
      <p className="texto-legenda text-grafite">
        Planilha com milhares de linhas?{" "}
        <Link
          href={`/empresas/${empresaId}/itens/lotes/novo`}
          className="text-nota underline underline-offset-2 rounded-sm"
        >
          Classifique em lote
        </Link>
        , em segundo plano.
      </p>
      <ImportarPlanilha
        empresa={empresa}
        estado={integrada ? "completo" : simulado(query, ["completo", "erro", "carregando"])}
        integrada={integrada}
      />
    </>
  );
}
