import {
  type MudancaDeCodigo,
  type ResumoDeDiferencas,
  ResumoDeDiferencasSchema,
  type TabelaComparadaSchema,
} from "@conferai/contratos";
import type postgres from "postgres";
import type { z } from "zod";
import { CodigoTabelaNaoEncontrado } from "./erros.ts";
import { listarVersoes, resolverVersao } from "./versao.ts";

export type TabelaComparada = z.infer<typeof TabelaComparadaSchema>;
export const TABELAS_COMPARADAS: TabelaComparada[] = ["ncm", "nbs", "cst", "cclasstrib"];

// shortcut: lista só as primeiras mudanças de cada tabela (os totais são completos); paginar quando uma
// comparação real passar disso na tela.
const LIMITE_POR_TABELA = 500;

type Campo = [rotulo: string, valor: string];
// `campos[0]` é sempre a descrição. Valores já em texto de leitura (datas DD/MM/AAAA, percentuais com vírgula).
type Linha = { versaoId: string; codigo: string; campos: Campo[] };

const data = (iso: string) => iso.split("-").reverse().join("/");
// A Receita publica 9999-12-31 para "sem fim".
const vigencia = (inicio: string, fim: string | null): Campo[] => [
  ["Vigente desde", data(inicio)],
  ...(fim && !fim.startsWith("9999") ? ([["Vigente até", data(fim)]] as Campo[]) : []),
];
const opcional = (rotulo: string, valor: string | null): Campo[] =>
  valor ? [[rotulo, valor]] : [];

type Filtro = { ids: string[]; codigo?: string };
const ondeCodigo = (sql: postgres.Sql, codigo?: string) =>
  codigo === undefined ? sql`` : sql`and codigo = ${codigo}`;

// Um código pode ter várias linhas de vigência na mesma Versão; vale a mais recente (como no detalhe).
const carregadores: Record<TabelaComparada, (sql: postgres.Sql, f: Filtro) => Promise<Linha[]>> = {
  ncm: async (sql, f) => {
    const linhas = await sql<
      {
        versao_id: string;
        codigo: string;
        descricao: string;
        inicio: string;
        fim: string | null;
        fundamentacao: string | null;
        vinculos: string | null;
      }[]
    >`
      select n.versao_id, n.codigo, n.descricao, n.inicio_vigencia::text as inicio,
             n.fim_vigencia::text as fim, n.fundamentacao_legal_resumo as fundamentacao,
             (select string_agg(v.classificacao_codigo, ', ' order by v.classificacao_codigo)
                from tabelas.vinculo_ncm_classificacao v
               where v.versao_id = n.versao_id and v.ncm = n.codigo) as vinculos
      from (
        select distinct on (versao_id, codigo) *
        from tabelas.ncm
        where versao_id in ${sql(f.ids)} ${ondeCodigo(sql, f.codigo)}
        order by versao_id, codigo, inicio_vigencia desc
      ) n
    `;
    return linhas.map((l) => ({
      versaoId: l.versao_id,
      codigo: l.codigo,
      campos: [
        ["Descrição", l.descricao],
        ...vigencia(l.inicio, l.fim),
        ...opcional("Fundamentação legal", l.fundamentacao),
        ...opcional("cClassTrib vinculados", l.vinculos),
      ],
    }));
  },

  nbs: async (sql, f) => {
    const linhas = await sql<
      {
        versao_id: string;
        codigo: string;
        descricao: string;
        lc116: string | null;
        inicio: string;
        fim: string | null;
        fundamentacao: string | null;
        vinculos: string | null;
      }[]
    >`
      select n.versao_id, n.codigo, n.descricao, n.lc116, n.inicio_vigencia::text as inicio,
             n.fim_vigencia::text as fim, n.fundamentacao_legal_resumo as fundamentacao,
             (select string_agg(v.classificacao_codigo, ', ' order by v.classificacao_codigo)
                from tabelas.vinculo_nbs_classificacao v
               where v.versao_id = n.versao_id and v.nbs = n.codigo) as vinculos
      from (
        select distinct on (versao_id, codigo) *
        from tabelas.nbs
        where versao_id in ${sql(f.ids)} ${ondeCodigo(sql, f.codigo)}
        order by versao_id, codigo, inicio_vigencia desc
      ) n
    `;
    return linhas.map((l) => ({
      versaoId: l.versao_id,
      codigo: l.codigo,
      campos: [
        ["Descrição", l.descricao],
        ...opcional("Item da LC 116/2003", l.lc116),
        ...vigencia(l.inicio, l.fim),
        ...opcional("Fundamentação legal", l.fundamentacao),
        ...opcional("cClassTrib vinculados", l.vinculos),
      ],
    }));
  },

  cst: async (sql, f) => {
    const linhas = await sql<
      { versao_id: string; codigo: string; descricao: string; inicio: string; fim: string | null }[]
    >`
      select distinct on (versao_id, codigo) versao_id, codigo, descricao,
             inicio_vigencia::text as inicio, fim_vigencia::text as fim
      from tabelas.situacao_tributaria
      where versao_id in ${sql(f.ids)} ${ondeCodigo(sql, f.codigo)}
      order by versao_id, codigo, inicio_vigencia desc
    `;
    return linhas.map((l) => ({
      versaoId: l.versao_id,
      codigo: l.codigo,
      campos: [["Descrição", l.descricao], ...vigencia(l.inicio, l.fim)],
    }));
  },

  cclasstrib: async (sql, f) => {
    const linhas = await sql<
      {
        versao_id: string;
        codigo: string;
        descricao: string;
        situacao: string;
        tipo: string;
        fundamentacao: string;
        inicio: string;
        fim: string | null;
        aliquotas: string | null;
      }[]
    >`
      select c.versao_id, c.codigo, c.descricao, c.situacao_codigo as situacao,
             c.tipo_aliquota as tipo, c.fundamentacao_legal as fundamentacao,
             c.inicio_vigencia::text as inicio, c.fim_vigencia::text as fim,
             (select string_agg(
                case a.tributo when 'cbs' then 'CBS' when 'ibs_estadual' then 'IBS estadual'
                               else 'IBS municipal' end
                || ' ' || coalesce(replace(a.valor::text, '.', ',') || '%', 'sem alíquota')
                || ' desde ' || to_char(a.inicio_vigencia, 'DD/MM/YYYY'),
                '; ' order by a.tributo, a.inicio_vigencia)
                from tabelas.aliquota_classificacao a
               where a.versao_id = c.versao_id and a.classificacao_codigo = c.codigo) as aliquotas
      from (
        select distinct on (versao_id, codigo) *
        from tabelas.classificacao_tributaria
        where versao_id in ${sql(f.ids)} ${ondeCodigo(sql, f.codigo)}
        order by versao_id, codigo, inicio_vigencia desc
      ) c
    `;
    return linhas.map((l) => ({
      versaoId: l.versao_id,
      codigo: l.codigo,
      campos: [
        ["Descrição", l.descricao],
        ["CST", l.situacao],
        ["Tipo de alíquota", l.tipo],
        ["Fundamentação legal", l.fundamentacao],
        ...vigencia(l.inicio, l.fim),
        ...opcional("Alíquotas", l.aliquotas),
      ],
    }));
  },
};

const descricaoDe = (l: Linha) => l.campos[0]?.[1] ?? "";

// O que mudou de `antes` para `depois`; `null` quando o código é o mesmo nas duas.
const comparar = (antes?: Linha, depois?: Linha): MudancaDeCodigo | null => {
  if (!antes && !depois) return null;
  if (!antes && depois) {
    return {
      codigo: depois.codigo,
      tipo: "acrescentado",
      descricao: descricaoDe(depois),
      campos: [],
    };
  }
  if (antes && !depois) {
    return { codigo: antes.codigo, tipo: "removido", descricao: descricaoDe(antes), campos: [] };
  }
  if (!antes || !depois) return null;
  const a = new Map(antes.campos);
  const d = new Map(depois.campos);
  const rotulos = [...new Set([...depois.campos, ...antes.campos].map(([r]) => r))];
  const campos = rotulos
    .filter((r) => a.get(r) !== d.get(r))
    .map((rotulo) => ({ rotulo, antes: a.get(rotulo) ?? null, depois: d.get(rotulo) ?? null }));
  return campos.length === 0
    ? null
    : { codigo: depois.codigo, tipo: "alterado", descricao: descricaoDe(depois), campos };
};

export const calcularDiffVersoes = async (
  sql: postgres.Sql,
  versaoAnteriorId: string,
  versaoNovaId: string,
): Promise<ResumoDeDiferencas> => {
  const tabelas = await Promise.all(
    TABELAS_COMPARADAS.map(async (tabela) => {
      const linhas = await carregadores[tabela](sql, { ids: [versaoAnteriorId, versaoNovaId] });
      const porCodigo = new Map<string, { antes?: Linha; depois?: Linha }>();
      for (const l of linhas) {
        const par = porCodigo.get(l.codigo) ?? {};
        if (l.versaoId === versaoAnteriorId) par.antes = l;
        if (l.versaoId === versaoNovaId) par.depois = l;
        porCodigo.set(l.codigo, par);
      }
      const mudancas = [...porCodigo.keys()]
        .sort()
        .flatMap(
          (codigo) => comparar(porCodigo.get(codigo)?.antes, porCodigo.get(codigo)?.depois) ?? [],
        );
      const totais = {
        acrescentados: mudancas.filter((m) => m.tipo === "acrescentado").length,
        removidos: mudancas.filter((m) => m.tipo === "removido").length,
        alterados: mudancas.filter((m) => m.tipo === "alterado").length,
      };
      return {
        tabela,
        totais,
        mudancas: mudancas.slice(0, LIMITE_POR_TABELA),
        truncado: mudancas.length > LIMITE_POR_TABELA,
      };
    }),
  );
  const soma = (k: "acrescentados" | "removidos" | "alterados") =>
    tabelas.reduce((s, t) => s + t.totais[k], 0);
  return {
    totais: {
      acrescentados: soma("acrescentados"),
      removidos: soma("removidos"),
      alterados: soma("alterados"),
    },
    tabelas,
  };
};

export const persistirDiffVersao = async (
  sql: postgres.Sql,
  versaoAnteriorId: string | null,
  versaoNovaId: string,
  resumo: ResumoDeDiferencas,
) => {
  await sql`
    insert into tabelas.diff_versao (versao_anterior_id, versao_nova_id, resumo)
    values (${versaoAnteriorId}, ${versaoNovaId}, ${JSON.stringify(resumo)}::jsonb)
    on conflict (versao_nova_id) do nothing
  `;
};

// Diferenças entre duas Versões quaisquer. O par que a sincronização já calculou (a anterior e a nova)
// vem de `tabelas.diff_versao`; qualquer outro par, ou linha em formato antigo, é calculado na hora
// (Versões são imutáveis, então o resultado é sempre o mesmo).
export const diferencasEntre = async (sql: postgres.Sql, deId: string, paraId: string) => {
  const [de, para] = await Promise.all([
    resolverVersao(sql, { versaoId: deId }),
    resolverVersao(sql, { versaoId: paraId }),
  ]);
  const [guardado] = await sql<{ resumo: unknown }[]>`
    select resumo from tabelas.diff_versao
    where versao_anterior_id = ${de.id} and versao_nova_id = ${para.id}
  `;
  const lido = ResumoDeDiferencasSchema.safeParse(guardado?.resumo);
  const resumo = lido.success ? lido.data : await calcularDiffVersoes(sql, de.id, para.id);
  return { de, para, ...resumo };
};

// Versões em que o código muda, da mais nova para a mais antiga. A primeira Versão guardada é só o ponto
// de partida: não há o que comparar com ela.
export const historicoDoCodigo = async (
  sql: postgres.Sql,
  tabela: TabelaComparada,
  codigo: string,
) => {
  const versoes = (await listarVersoes(sql)).toReversed();
  const linhas = await carregadores[tabela](sql, { ids: versoes.map((v) => v.id), codigo });
  if (linhas.length === 0) throw new CodigoTabelaNaoEncontrado();
  const daVersao = new Map(linhas.map((l) => [l.versaoId, l]));
  const mudancas = versoes.flatMap((versao, i) => {
    const anterior = versoes[i - 1];
    if (!anterior) return [];
    const m = comparar(daVersao.get(anterior.id), daVersao.get(versao.id));
    return m ? [{ ...m, versao, versaoAnterior: anterior }] : [];
  });
  return { codigo, mudancas: mudancas.toReversed() };
};
