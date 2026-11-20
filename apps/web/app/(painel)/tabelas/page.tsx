import type { Metadata } from "next";
import { IndiceDeTabelas } from "../../../componentes/telas/tabelas";
import { RegiaoDeErro } from "../../../componentes/telas/tabelas-comum";
import { CabecalhoPagina } from "../../../componentes/ui/cabecalho-pagina";
import { listarTabelas } from "../../../dominio/fonte";
import {
  estadoDaSincronizacao,
  listarVersoes,
  temApi,
  tentar,
  totaisDasTabelas,
  versaoDaUrl,
  versaoVigenteDe,
} from "../../../dominio/tabelas";
import { um } from "../../../prototipo/params";

export const metadata: Metadata = { title: "Tabelas" };

export default async function Tabelas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const query = await searchParams;
  const versaoId = versaoDaUrl(um(query.versao));
  const consulta = await tentar(async () => {
    const versoes = await listarVersoes();
    const vigente = versaoVigenteDe(versoes);
    // Versão pedida que não existe é ignorada e vale a vigente (5.1, regra 3).
    const versao = versoes.find((v) => v.id === versaoId) ?? vigente;
    return {
      versao,
      totais: versao ? await totaisDasTabelas(versao.id) : undefined,
      sincronizacao: await estadoDaSincronizacao(),
    };
  });
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <CabecalhoPagina
        titulo="Tabelas oficiais"
        descricao="NCM, NBS, CST, cClassTrib, alíquotas e fundamentação legal, em Versões datadas."
      />
      {consulta.ok ? (
        <IndiceDeTabelas
          tabelas={(await listarTabelas()).map((t) => ({
            ...t,
            total: temApi(t.id) && consulta.valor.totais ? consulta.valor.totais[t.id] : t.total,
            ilustrativa: !temApi(t.id),
          }))}
          vigente={consulta.valor.versao}
          versaoNaUrl={consulta.valor.versao?.id === versaoId ? versaoId : undefined}
          sincronizacao={consulta.valor.sincronizacao}
        />
      ) : (
        <RegiaoDeErro titulo="Não foi possível carregar as tabelas" href="/tabelas" />
      )}
    </div>
  );
}
