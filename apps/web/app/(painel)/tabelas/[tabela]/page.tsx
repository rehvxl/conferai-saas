import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsultaDeTabela } from "../../../../componentes/telas/tabelas";
import { RegiaoDeErro, RegiaoSemVersao } from "../../../../componentes/telas/tabelas-comum";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import {
  type Consultada,
  consultarIlustrativaNaVersao,
  consultarTabela,
  dataDaUrl,
  estadoDaSincronizacao,
  hoje,
  listarVersoes,
  resolverVersaoEm,
  temApi,
  temDetalhe,
  tentar,
  versaoDaUrl,
  versaoVigenteDe,
} from "../../../../dominio/tabelas";
import { inteiro, montarUrl, um } from "../../../../prototipo/params";
import { tabelaValida } from "../../../../prototipo/tabelas";

const tituloDe = (tabela: string) =>
  tabela === "cclasstrib"
    ? "cClassTrib"
    : tabela === "fundamentacao-legal"
      ? "de fundamentação legal"
      : tabela.toUpperCase();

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
  const em = dataDaUrl(um(query.em));
  const cabecalho = <CabecalhoPagina titulo={`Tabela ${tituloDe(tabela)}`} />;

  // A data resolve para a Versão vigente nela e a URL passa a ter `versao` (D4).
  let foraDoIntervalo: string | undefined;
  if (em) {
    const resolvida = await tentar(() => resolverVersaoEm(em));
    if (!resolvida.ok) return erro(cabecalho, base);
    if (resolvida.valor) {
      redirect(montarUrl(base, query, { em: undefined, versao: resolvida.valor.id }));
    }
    foraDoIntervalo = em;
  }

  const dados = await tentar(async () => {
    const versoes = await listarVersoes();
    const vigente = versaoVigenteDe(versoes);
    if (!vigente) return null;
    const versaoId = versaoDaUrl(um(query.versao));
    const consulta = { q: um(query.q), pagina: inteiro(query.pagina) };
    const consultada: Consultada = temApi(tabela)
      ? await consultarTabela(tabela, { ...consulta, versaoId })
      : await consultarIlustrativaNaVersao(
          tabela,
          consulta,
          versoes.find((v) => v.id === versaoId) ?? vigente,
        );
    return { versoes, vigente, sincronizacao: await estadoDaSincronizacao(), ...consultada };
  });
  if (!dados.ok) return erro(cabecalho, base);
  if (!dados.valor) {
    return (
      <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
        {cabecalho}
        <RegiaoSemVersao />
      </div>
    );
  }
  const { versoes, vigente, versao, pagina, sincronizacao } = dados.valor;
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {cabecalho}
      <ConsultaDeTabela
        tabela={tabela}
        pagina={pagina}
        versao={versao}
        versoes={versoes}
        params={query}
        sincronizacao={sincronizacao}
        ilustrativa={!temApi(tabela)}
        comDetalhe={temDetalhe(tabela)}
        foraDoIntervalo={foraDoIntervalo}
        intervalo={{ de: versoes.at(-1)?.dataIso ?? vigente.dataIso, ate: hoje() }}
      />
    </div>
  );
}

const erro = (cabecalho: React.ReactNode, base: string) => (
  <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
    {cabecalho}
    <RegiaoDeErro titulo="Não foi possível carregar os códigos" href={base} />
  </div>
);
