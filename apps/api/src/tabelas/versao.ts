import type { VersaoTabelasResumo } from "@conferai/contratos";
import type postgres from "postgres";
import { VersaoTabelasInexistenteParaData, VersaoTabelasNaoEncontrada } from "./erros.ts";

type LinhaVersao = {
  id: string;
  rotulo: string;
  sequencia: number;
  data_publicacao: string;
  codigo_receita: string;
  vigente: boolean;
};

const paraResumo = (l: LinhaVersao): VersaoTabelasResumo => ({
  id: l.id,
  rotulo: l.rotulo,
  sequencia: l.sequencia,
  dataPublicacao: l.data_publicacao,
  codigoReceita: l.codigo_receita,
  vigente: l.vigente,
});

export const listarVersoes = async (sql: postgres.Sql) => {
  const linhas = await sql<LinhaVersao[]>`
    select id, rotulo, sequencia, data_publicacao::text, codigo_receita, vigente
    from tabelas.versao
    order by sequencia desc
  `;
  return linhas.map(paraResumo);
};

export const resolverVersao = async (
  sql: postgres.Sql,
  opcoes: { versaoId?: string; em?: string },
): Promise<VersaoTabelasResumo> => {
  if (opcoes.versaoId) {
    const [linha] = await sql<LinhaVersao[]>`
      select id, rotulo, sequencia, data_publicacao::text, codigo_receita, vigente
      from tabelas.versao where id = ${opcoes.versaoId}
    `;
    if (!linha) throw new VersaoTabelasNaoEncontrada();
    return paraResumo(linha);
  }

  if (opcoes.em) {
    const [linha] = await sql<LinhaVersao[]>`
      select id, rotulo, sequencia, data_publicacao::text, codigo_receita, vigente
      from tabelas.versao
      where data_publicacao <= ${opcoes.em}::date
      order by data_publicacao desc, sequencia desc
      limit 1
    `;
    if (!linha) throw new VersaoTabelasInexistenteParaData();
    return paraResumo(linha);
  }

  const [linha] = await sql<LinhaVersao[]>`
    select id, rotulo, sequencia, data_publicacao::text, codigo_receita, vigente
    from tabelas.versao
    where vigente
    order by sequencia desc
    limit 1
  `;
  if (!linha) throw new VersaoTabelasNaoEncontrada();
  return paraResumo(linha);
};
