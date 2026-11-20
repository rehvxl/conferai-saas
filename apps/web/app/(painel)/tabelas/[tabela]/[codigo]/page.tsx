import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetalheDoCodigo } from "../../../../../componentes/telas/tabela-codigo";
import { RegiaoDeErro } from "../../../../../componentes/telas/tabelas-comum";
import { obterCodigo as obterIlustrativo } from "../../../../../dominio/fonte";
import {
  hoje,
  listarVersoes,
  obterCodigo,
  possivelmenteDesatualizada,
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
  const versaoId = versaoDaUrl(um(query.versao));
  const dados = await tentar(async () => {
    const versoes = await listarVersoes();
    const vigente = versaoVigenteDe(versoes);
    if (temApi(tabela)) {
      const r = await obterCodigo(tabela as "ncm" | "nbs" | "cclasstrib", codigo, { versaoId });
      return r && { ...r, vigente };
    }
    const ilustrativo = await obterIlustrativo(tabela, codigo);
    const versao = versoes.find((v) => v.id === versaoId) ?? vigente;
    return ilustrativo && versao && { versao, codigo: ilustrativo, vigente };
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
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <DetalheDoCodigo
        codigo={dados.valor.codigo}
        versao={dados.valor.versao}
        desatualizada={possivelmenteDesatualizada(dados.valor.vigente, hoje())}
        ilustrativo={!temApi(tabela)}
      />
    </div>
  );
}
