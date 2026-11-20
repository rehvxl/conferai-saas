import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetalheDoCodigo } from "../../../../../componentes/telas/tabela-codigo";
import {
  AvisoForaDoIntervalo,
  ConsultaPorData,
  RegiaoDeErro,
} from "../../../../../componentes/telas/tabelas-comum";
import { obterCodigo as obterIlustrativo } from "../../../../../dominio/fonte";
import {
  dataDaUrl,
  estadoDaSincronizacao,
  historicoDoCodigo,
  hoje,
  listarVersoes,
  obterCodigo,
  resolverVersaoEm,
  temApi,
  temDetalhe,
  tentar,
  versaoDaUrl,
  versaoVigenteDe,
} from "../../../../../dominio/tabelas";
import { um } from "../../../../../prototipo/params";
import { tabelaValida } from "../../../../../prototipo/tabelas";

export const metadata: Metadata = { title: "Código das tabelas" };

export default async function Codigo({
  params,
  searchParams,
}: {
  params: Promise<{ tabela: string; codigo: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const p = await params;
  const tabela = tabelaValida(p.tabela);
  if (!temDetalhe(tabela)) notFound();
  const query = await searchParams;
  const codigo = decodeURIComponent(p.codigo);
  const em = dataDaUrl(um(query.em));
  const dados = await tentar(async () => {
    const versoes = await listarVersoes();
    const vigente = versaoVigenteDe(versoes);
    const sincronizacao = await estadoDaSincronizacao();
    // A data resolve para a Versão vigente nela; a vigência do código na data vem da API (`em`).
    const resolvida = em ? await resolverVersaoEm(em) : undefined;
    if (em && !resolvida) return { tipo: "fora" as const, data: em, versoes };
    const versaoId = resolvida?.id ?? versaoDaUrl(um(query.versao));
    if (temApi(tabela)) {
      const t = tabela as "ncm" | "nbs" | "cclasstrib";
      const [r, historico] = await Promise.all([
        obterCodigo(t, codigo, { versaoId, em }),
        historicoDoCodigo(t, codigo),
      ]);
      return (
        r && { tipo: "codigo" as const, ...r, codigo: { ...r.codigo, historico }, sincronizacao }
      );
    }
    const ilustrativo = await obterIlustrativo(tabela, codigo);
    const versao = versoes.find((v) => v.id === versaoId) ?? vigente;
    return (
      (ilustrativo &&
        versao && { tipo: "codigo" as const, versao, codigo: ilustrativo, sincronizacao }) ||
      null
    );
  });
  if (!dados.ok) {
    return (
      <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
        <RegiaoDeErro
          titulo="Não foi possível carregar o código"
          href={`/tabelas/${tabela}/${p.codigo}`}
        />
      </div>
    );
  }
  if (!dados.valor) notFound();
  if (dados.valor.tipo === "fora") {
    const { data, versoes } = dados.valor;
    return (
      <div className="flex max-w-3xl flex-col gap-4 px-4 py-6 xl:px-8">
        <AvisoForaDoIntervalo
          data={data}
          intervalo={{ de: versoes.at(-1)?.dataIso ?? data, ate: hoje() }}
        />
        <ConsultaPorData base={`/tabelas/${tabela}/${p.codigo}`} params={{}} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <DetalheDoCodigo
        codigo={dados.valor.codigo}
        versao={dados.valor.versao}
        sincronizacao={dados.valor.sincronizacao}
        ilustrativo={!temApi(tabela)}
        em={temApi(tabela) ? em : undefined}
      />
    </div>
  );
}
