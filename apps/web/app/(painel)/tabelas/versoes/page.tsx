import type { Metadata } from "next";
import { ListaDeVersoes } from "../../../../componentes/telas/tabela-codigo";
import { RegiaoDeErro } from "../../../../componentes/telas/tabelas-comum";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { estadoDaSincronizacao, listarVersoes, tentar } from "../../../../dominio/tabelas";

export const metadata: Metadata = { title: "Versões das tabelas" };

// Lê a API a cada pedido; sem isso o Next tentaria renderizar a página no `next build`.
export const dynamic = "force-dynamic";

export default async function Versoes() {
  const consulta = await tentar(async () => ({
    versoes: await listarVersoes(),
    sincronizacao: await estadoDaSincronizacao(),
  }));
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <CabecalhoPagina
        titulo="Versões das tabelas"
        descricao="Cada Versão é um retrato datado das tabelas oficiais. Todo resultado registra a Versão que o gerou."
      />
      {consulta.ok ? (
        <ListaDeVersoes
          versoes={consulta.valor.versoes}
          sincronizacao={consulta.valor.sincronizacao}
        />
      ) : (
        <RegiaoDeErro titulo="Não foi possível carregar as Versões" href="/tabelas/versoes" />
      )}
    </div>
  );
}
