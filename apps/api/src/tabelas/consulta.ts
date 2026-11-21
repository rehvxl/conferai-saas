import type {
  BuscaTabelasQuery,
  CClassTribDetalhe,
  CClassTribResumo,
  CstResumo,
  NbsDetalhe,
  NbsResumo,
  NcmDetalhe,
  NcmResumo,
  VersaoTabelasResumo,
} from "@conferai/contratos";
import type postgres from "postgres";
import { CodigoTabelaNaoEncontrado } from "./erros.ts";
import { padraoBuscaLike } from "./util.ts";
import { resolverVersao } from "./versao.ts";

const paginacao = (total: number, pagina: number, tamanhoPagina: number) => ({
  pagina,
  tamanhoPagina,
  totalItens: total,
  totalPaginas: Math.ceil(total / tamanhoPagina) || 0,
});

const vigencia = (inicio: string, fim: string | null) => ({
  inicioVigencia: inicio,
  fimVigencia: fim,
});

type ConsultaBase = Pick<
  BuscaTabelasQuery,
  "versaoId" | "em" | "pagina" | "tamanhoPagina" | "busca"
>;

const resolver = (sql: postgres.Sql, q: ConsultaBase) =>
  resolverVersao(sql, { versaoId: q.versaoId, em: q.em });

// Com `em`, o detalhe prefere a vigência que cobre a data; sem ela (ou sem nenhuma que cubra) vale a mais recente.
// Sem data, vale hoje em Brasília: um código com linha futura (o 200003 tem o art. 409, § 2º, a partir de 2027)
// não pode aparecer no lugar da que vigora hoje (art. 125).
const hojeEmBrasilia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const cobreEm = (sql: postgres.Sql, em?: string) =>
  sql`${em ?? hojeEmBrasilia()}::date between inicio_vigencia and coalesce(fim_vigencia, 'infinity'::date)`;

export const buscarNcm = async (sql: postgres.Sql, q: ConsultaBase) => {
  const versao = await resolver(sql, q);
  const offset = (q.pagina - 1) * q.tamanhoPagina;
  const termo = q.busca ? padraoBuscaLike(q.busca) : null;

  const contagens = termo
    ? await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.ncm
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
      `
    : await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.ncm where versao_id = ${versao.id}
      `;
  const total = contagens[0]?.total ?? 0;

  const linhas = termo
    ? await sql<
        {
          codigo: string;
          descricao: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
          fundamentacao_legal_resumo: string | null;
        }[]
      >`
        select codigo, descricao, inicio_vigencia::text, fim_vigencia::text, fundamentacao_legal_resumo
        from tabelas.ncm
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `
    : await sql<
        {
          codigo: string;
          descricao: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
          fundamentacao_legal_resumo: string | null;
        }[]
      >`
        select codigo, descricao, inicio_vigencia::text, fim_vigencia::text, fundamentacao_legal_resumo
        from tabelas.ncm
        where versao_id = ${versao.id}
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `;

  const itens: NcmResumo[] = linhas.map((l) => ({
    codigo: l.codigo,
    descricao: l.descricao,
    vigencia: vigencia(l.inicio_vigencia, l.fim_vigencia),
    fundamentacaoLegalResumo: l.fundamentacao_legal_resumo,
  }));

  return { versao, paginacao: paginacao(total, q.pagina, q.tamanhoPagina), itens };
};

export const detalheNcm = async (
  sql: postgres.Sql,
  codigo: string,
  versaoId?: string,
  em?: string,
) => {
  const versao = await resolverVersao(sql, { versaoId, em });
  const [linha] = await sql<
    { codigo: string; descricao: string; inicio_vigencia: string; fim_vigencia: string | null }[]
  >`
    select codigo, descricao, inicio_vigencia::text, fim_vigencia::text
    from tabelas.ncm where versao_id = ${versao.id} and codigo = ${codigo}
    order by ${cobreEm(sql, em)} desc nulls last, inicio_vigencia desc
    limit 1
  `;
  if (!linha) throw new CodigoTabelaNaoEncontrado();

  const classificacoes = await sql<
    {
      codigo: string;
      descricao: string;
      situacao_codigo: string;
      fundamentacao_legal: string;
      inicio_vigencia: string;
      fim_vigencia: string | null;
    }[]
  >`
    select c.codigo, c.descricao, c.situacao_codigo, c.fundamentacao_legal,
           c.inicio_vigencia::text, c.fim_vigencia::text
    from tabelas.vinculo_ncm_classificacao v
    join tabelas.classificacao_tributaria c
      on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
    where v.versao_id = ${versao.id} and v.ncm = ${codigo}
    order by c.codigo
  `;

  const detalhe: NcmDetalhe = {
    versao,
    codigo: linha.codigo,
    descricao: linha.descricao,
    vigencia: vigencia(linha.inicio_vigencia, linha.fim_vigencia),
    classificacoes: classificacoes.map((c) => ({
      codigo: c.codigo,
      descricao: c.descricao,
      situacaoCodigo: c.situacao_codigo,
      fundamentacaoLegal: c.fundamentacao_legal,
      vigencia: vigencia(c.inicio_vigencia, c.fim_vigencia),
    })),
  };
  return detalhe;
};

export const buscarNbs = async (sql: postgres.Sql, q: ConsultaBase) => {
  const versao = await resolver(sql, q);
  const offset = (q.pagina - 1) * q.tamanhoPagina;
  const termo = q.busca ? padraoBuscaLike(q.busca) : null;

  const contagensNbs = termo
    ? await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.nbs
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
      `
    : await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.nbs where versao_id = ${versao.id}
      `;
  const total = contagensNbs[0]?.total ?? 0;

  const linhas = termo
    ? await sql<
        {
          codigo: string;
          descricao: string;
          lc116: string | null;
          inicio_vigencia: string;
          fim_vigencia: string | null;
          fundamentacao_legal_resumo: string | null;
        }[]
      >`
        select codigo, descricao, lc116, inicio_vigencia::text, fim_vigencia::text, fundamentacao_legal_resumo
        from tabelas.nbs
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `
    : await sql<
        {
          codigo: string;
          descricao: string;
          lc116: string | null;
          inicio_vigencia: string;
          fim_vigencia: string | null;
          fundamentacao_legal_resumo: string | null;
        }[]
      >`
        select codigo, descricao, lc116, inicio_vigencia::text, fim_vigencia::text, fundamentacao_legal_resumo
        from tabelas.nbs
        where versao_id = ${versao.id}
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `;

  return {
    versao,
    paginacao: paginacao(total, q.pagina, q.tamanhoPagina),
    itens: linhas.map(
      (l): NbsResumo => ({
        codigo: l.codigo,
        descricao: l.descricao,
        lc116: l.lc116,
        vigencia: vigencia(l.inicio_vigencia, l.fim_vigencia),
        fundamentacaoLegalResumo: l.fundamentacao_legal_resumo,
      }),
    ),
  };
};

export const detalheNbs = async (
  sql: postgres.Sql,
  codigo: string,
  versaoId?: string,
  em?: string,
) => {
  const versao = await resolverVersao(sql, { versaoId, em });
  const [linha] = await sql<
    {
      codigo: string;
      descricao: string;
      lc116: string | null;
      inicio_vigencia: string;
      fim_vigencia: string | null;
    }[]
  >`
    select codigo, descricao, lc116, inicio_vigencia::text, fim_vigencia::text
    from tabelas.nbs where versao_id = ${versao.id} and codigo = ${codigo}
    order by ${cobreEm(sql, em)} desc nulls last, inicio_vigencia desc
    limit 1
  `;
  if (!linha) throw new CodigoTabelaNaoEncontrado();

  const classificacoes = await sql<
    {
      codigo: string;
      descricao: string;
      situacao_codigo: string;
      fundamentacao_legal: string;
      inicio_vigencia: string;
      fim_vigencia: string | null;
    }[]
  >`
    select c.codigo, c.descricao, c.situacao_codigo, c.fundamentacao_legal,
           c.inicio_vigencia::text, c.fim_vigencia::text
    from tabelas.vinculo_nbs_classificacao v
    join tabelas.classificacao_tributaria c
      on c.versao_id = v.versao_id and c.codigo = v.classificacao_codigo
    where v.versao_id = ${versao.id} and v.nbs = ${codigo}
    order by c.codigo
  `;

  const detalhe: NbsDetalhe = {
    versao,
    codigo: linha.codigo,
    descricao: linha.descricao,
    lc116: linha.lc116,
    vigencia: vigencia(linha.inicio_vigencia, linha.fim_vigencia),
    classificacoes: classificacoes.map((c) => ({
      codigo: c.codigo,
      descricao: c.descricao,
      situacaoCodigo: c.situacao_codigo,
      fundamentacaoLegal: c.fundamentacao_legal,
      vigencia: vigencia(c.inicio_vigencia, c.fim_vigencia),
    })),
  };
  return detalhe;
};

export const buscarCst = async (sql: postgres.Sql, q: ConsultaBase) => {
  const versao = await resolver(sql, q);
  const offset = (q.pagina - 1) * q.tamanhoPagina;
  const termo = q.busca ? padraoBuscaLike(q.busca) : null;

  const contagensCst = termo
    ? await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.situacao_tributaria
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
      `
    : await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.situacao_tributaria where versao_id = ${versao.id}
      `;
  const total = contagensCst[0]?.total ?? 0;

  const linhas = termo
    ? await sql<
        {
          codigo: string;
          descricao: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
        }[]
      >`
        select codigo, descricao, inicio_vigencia::text, fim_vigencia::text
        from tabelas.situacao_tributaria
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `
    : await sql<
        {
          codigo: string;
          descricao: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
        }[]
      >`
        select codigo, descricao, inicio_vigencia::text, fim_vigencia::text
        from tabelas.situacao_tributaria
        where versao_id = ${versao.id}
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `;

  return {
    versao,
    paginacao: paginacao(total, q.pagina, q.tamanhoPagina),
    itens: linhas.map(
      (l): CstResumo => ({
        codigo: l.codigo,
        descricao: l.descricao,
        vigencia: vigencia(l.inicio_vigencia, l.fim_vigencia),
      }),
    ),
  };
};

export const buscarCClassTrib = async (sql: postgres.Sql, q: ConsultaBase) => {
  const versao = await resolver(sql, q);
  const offset = (q.pagina - 1) * q.tamanhoPagina;
  const termo = q.busca ? padraoBuscaLike(q.busca) : null;

  const contagensCt = termo
    ? await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.classificacao_tributaria
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
      `
    : await sql<{ total: number }[]>`
        select count(*)::int as total from tabelas.classificacao_tributaria where versao_id = ${versao.id}
      `;
  const total = contagensCt[0]?.total ?? 0;

  const linhas = termo
    ? await sql<
        {
          codigo: string;
          descricao: string;
          situacao_codigo: string;
          tipo_aliquota: string;
          fundamentacao_legal: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
        }[]
      >`
        select codigo, descricao, situacao_codigo, tipo_aliquota, fundamentacao_legal,
               inicio_vigencia::text, fim_vigencia::text
        from tabelas.classificacao_tributaria
        where versao_id = ${versao.id}
        and (codigo ilike ${termo} escape '\\' or descricao_busca like ${termo} escape '\\')
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `
    : await sql<
        {
          codigo: string;
          descricao: string;
          situacao_codigo: string;
          tipo_aliquota: string;
          fundamentacao_legal: string;
          inicio_vigencia: string;
          fim_vigencia: string | null;
        }[]
      >`
        select codigo, descricao, situacao_codigo, tipo_aliquota, fundamentacao_legal,
               inicio_vigencia::text, fim_vigencia::text
        from tabelas.classificacao_tributaria
        where versao_id = ${versao.id}
        order by codigo
        limit ${q.tamanhoPagina} offset ${offset}
      `;

  return {
    versao,
    paginacao: paginacao(total, q.pagina, q.tamanhoPagina),
    itens: linhas.map(
      (l): CClassTribResumo => ({
        codigo: l.codigo,
        descricao: l.descricao,
        situacaoCodigo: l.situacao_codigo,
        tipoAliquota: l.tipo_aliquota,
        fundamentacaoLegal: l.fundamentacao_legal,
        vigencia: vigencia(l.inicio_vigencia, l.fim_vigencia),
      }),
    ),
  };
};

export const detalheCClassTrib = async (
  sql: postgres.Sql,
  codigo: string,
  versaoId?: string,
  em?: string,
) => {
  const versao = await resolverVersao(sql, { versaoId, em });
  const [linha] = await sql<
    {
      codigo: string;
      descricao: string;
      situacao_codigo: string;
      tipo_aliquota: string;
      fundamentacao_legal: string;
      inicio_vigencia: string;
      fim_vigencia: string | null;
    }[]
  >`
    select codigo, descricao, situacao_codigo, tipo_aliquota, fundamentacao_legal,
           inicio_vigencia::text, fim_vigencia::text
    from tabelas.classificacao_tributaria
    where versao_id = ${versao.id} and codigo = ${codigo}
    order by ${cobreEm(sql, em)} desc nulls last, inicio_vigencia desc
    limit 1
  `;
  if (!linha) throw new CodigoTabelaNaoEncontrado();

  const [situacao] = await sql<{ descricao: string }[]>`
    select descricao from tabelas.situacao_tributaria
    where versao_id = ${versao.id} and codigo = ${linha.situacao_codigo}
  `;

  const aliquotas = await sql<
    {
      tributo: "cbs" | "ibs_estadual" | "ibs_municipal";
      valor: string | null;
      inicio_vigencia: string;
      fim_vigencia: string | null;
    }[]
  >`
    select tributo, valor::text, inicio_vigencia::text, fim_vigencia::text
    from tabelas.aliquota_classificacao
    where versao_id = ${versao.id} and classificacao_codigo = ${codigo}
    order by tributo, inicio_vigencia
  `;

  const detalhe: CClassTribDetalhe = {
    versao,
    codigo: linha.codigo,
    descricao: linha.descricao,
    situacaoCodigo: linha.situacao_codigo,
    situacaoDescricao: situacao?.descricao ?? "",
    tipoAliquota: linha.tipo_aliquota,
    fundamentacaoLegal: linha.fundamentacao_legal,
    vigencia: vigencia(linha.inicio_vigencia, linha.fim_vigencia),
    aliquotas: aliquotas.map((a) => ({
      tributo: a.tributo,
      valor: a.valor,
      vigencia: vigencia(a.inicio_vigencia, a.fim_vigencia),
    })),
  };
  return detalhe;
};

/** Ponto de extensão para outros módulos obterem o retrato do motor. */
export const obterRetratoMotor = async (sql: postgres.Sql, versao: VersaoTabelasResumo) => {
  const [linha] = await sql<{ retrato_motor: unknown }[]>`
    select retrato_motor from tabelas.versao where id = ${versao.id}
  `;
  return linha?.retrato_motor;
};
