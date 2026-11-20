import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { ConsultaDeTabela } from "../../../../componentes/telas/tabelas";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { consultarTabela, intervaloDasVersoes, versaoVigenteEm } from "../../../../dominio/fonte";
import { inteiro, montarUrl, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";
import { tabelaValida, versaoConsultada } from "../../../../prototipo/tabelas";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ tabela: string }>;
}): Promise<Metadata> => ({
  title: `Tabela ${tabelaValida((await params).tabela).toUpperCase()}`,
});

export default async function Tabela({
  params,
  searchParams,
}: {
  params: Promise<{ tabela: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const tabela = tabelaValida((await params).tabela);
  const query = await searchParams;
  const base = `/tabelas/${tabela}`;
  const em = um(query.em);
  const intervalo = await intervaloDasVersoes();
  let foraDoIntervalo: string | undefined;
  if (em) {
    // A data resolve para a Versão vigente nela e a URL passa a ter `versao` (D4).
    const v = await versaoVigenteEm(em);
    if (v) redirect(montarUrl(base, query, { em: undefined, versao: v.id }));
    foraDoIntervalo = em;
  }
  const { versoes, versao } = await versaoConsultada(um(query.versao));
  const pagina = await consultarTabela(tabela, { q: um(query.q), pagina: inteiro(query.pagina) });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo
        base={base}
        params={query}
        estados={[
          "completo",
          "carregando",
          "vazio",
          "erro",
          { valor: "limite", rotulo: "Plano Gratuito" },
          "desatualizadas",
        ]}
      />
      <CabecalhoPagina
        titulo={`Tabela ${tabela === "cclasstrib" ? "cClassTrib" : tabela === "fundamentacao-legal" ? "de fundamentação legal" : tabela.toUpperCase()}`}
      />
      <ConsultaDeTabela
        tabela={tabela}
        pagina={pagina}
        versao={versao}
        versoes={versoes}
        params={query}
        estado={simulado(query)}
        foraDoIntervalo={foraDoIntervalo}
        intervalo={intervalo}
      />
    </div>
  );
}
