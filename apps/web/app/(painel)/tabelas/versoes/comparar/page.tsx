import type { Metadata } from "next";
import { CompararVersoes } from "../../../../../componentes/telas/tabela-versoes";
import { RegiaoDeErro, RegiaoSemVersao } from "../../../../../componentes/telas/tabelas-comum";
import { CabecalhoPagina } from "../../../../../componentes/ui/cabecalho-pagina";
import {
  compararVersoes,
  estadoDaSincronizacao,
  listarVersoes,
  tentar,
  versaoDaUrl,
  versaoVigenteDe,
} from "../../../../../dominio/tabelas";
import { um } from "../../../../../prototipo/params";

export const metadata: Metadata = { title: "Comparar Versões das tabelas" };

// Lê a API a cada pedido; sem isso o Next tentaria renderizar a página no `next build`.
export const dynamic = "force-dynamic";

// Padrão: a anterior e a vigente (5.2, T5). Versão pedida que não existe vale o padrão (5.1, regra 3).
export default async function Comparar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const cabecalho = <CabecalhoPagina titulo="Comparar Versões das tabelas" />;
  const dados = await tentar(async () => {
    const versoes = await listarVersoes();
    const vigente = versaoVigenteDe(versoes);
    if (!vigente) return null;
    const achar = (id?: string) => versoes.find((v) => v.id === versaoDaUrl(id));
    const para = achar(um(query.para)) ?? vigente;
    const de = achar(um(query.de)) ?? versoes[versoes.indexOf(para) + 1] ?? para;
    return {
      versoes,
      comparacao: await compararVersoes(de.id, para.id),
      sincronizacao: await estadoDaSincronizacao(),
    };
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      {cabecalho}
      {!dados.ok ? (
        <RegiaoDeErro
          titulo="Não foi possível comparar as Versões"
          href="/tabelas/versoes/comparar"
        />
      ) : dados.valor ? (
        <CompararVersoes {...dados.valor} />
      ) : (
        <RegiaoSemVersao />
      )}
    </div>
  );
}
