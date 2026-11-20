import type { PlanoId } from "@conferai/contratos";
import { and, count, eq, sql, sum } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import type { Classificacoes } from "../classificacao/servico.ts";
import type { Contas } from "../contas/sessao.ts";
import { inicioDoMes, renovacaoDoMes } from "../periodo.ts";
import { ContaNaoEncontrada } from "../planos/erros.ts";
import type { Planos } from "../planos/index.ts";
import { limiteEfetivoUsd } from "./orcamento.ts";
import { chamada, eventoOrcamento, orcamentoMensal } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;

const usd = (n: number) => n.toFixed(6);

const periodoDe = (agora: () => Date, periodo?: string) => periodo ?? inicioDoMes(agora());

const fimDoPeriodo = (periodo: string) => renovacaoDoMes(new Date(`${periodo}T15:00:00.000Z`));

const noMes = (coluna: typeof chamada.em, periodo: string) =>
  and(
    sql`(timezone('America/Sao_Paulo', ${coluna})::date >= ${periodo}::date)`,
    sql`(timezone('America/Sao_Paulo', ${coluna})::date < ${fimDoPeriodo(periodo)}::date)`,
  );

export type DependenciasAdminUsoIa = {
  db: Db;
  sql: postgres.Sql;
  planos: Pick<
    Planos,
    "contagensPorPlano" | "totalConsumoNoMes" | "listarContasDoAdmin" | "contaDoAdmin"
  >;
  contas: Pick<Contas, "buscarConta" | "emailsDe">;
  classificacao: () => Pick<Classificacoes, "metricasIaNoPeriodo">;
  agora?: () => Date;
};

export const criarAdminUsoIa = ({
  db,
  sql,
  planos,
  contas,
  classificacao,
  agora = () => new Date(),
}: DependenciasAdminUsoIa) => {
  const metricasDoMes = async (periodo: string) => {
    const [custoRow, chamadasRow, ia] = await Promise.all([
      db
        .select({ total: sum(orcamentoMensal.custoUsd) })
        .from(orcamentoMensal)
        .where(eq(orcamentoMensal.periodo, periodo)),
      db.select({ total: count() }).from(chamada).where(noMes(chamada.em, periodo)),
      classificacao().metricasIaNoPeriodo(periodo, fimDoPeriodo(periodo)),
    ]);
    const totalChamadasIa = chamadasRow[0]?.total ?? 0;
    const custo = Number(custoRow[0]?.total ?? 0);
    const sugestoesIa = ia.sugestoes;
    const taxaCache =
      sugestoesIa > 0 ? Math.max(0, Math.min(1, 1 - totalChamadasIa / sugestoesIa)) : 0;
    const taxaARevisar = sugestoesIa > 0 ? ia.aRevisar / sugestoesIa : 0;
    return { totalChamadasIa, custo, taxaCache, taxaARevisar };
  };

  const usoDaConta = async (contaId: string, periodo: string) => {
    const [custoRow, chamadasRow] = await Promise.all([
      db
        .select({ custo: orcamentoMensal.custoUsd })
        .from(orcamentoMensal)
        .where(and(eq(orcamentoMensal.contaId, contaId), eq(orcamentoMensal.periodo, periodo))),
      db
        .select({ total: count() })
        .from(chamada)
        .where(and(eq(chamada.contaId, contaId), noMes(chamada.em, periodo))),
    ]);
    const custo = Number(custoRow[0]?.custo ?? 0);
    const uso = chamadasRow[0]?.total ?? 0;
    return { uso, custo };
  };

  const resumo = async (periodoInformado?: string) => {
    const periodo = periodoDe(agora, periodoInformado);
    const [contasPorPlano, totalClassificacoes, m] = await Promise.all([
      planos.contagensPorPlano(),
      planos.totalConsumoNoMes(periodo, "classificacao"),
      metricasDoMes(periodo),
    ]);
    return {
      periodo,
      contasPorPlano,
      totalClassificacoes,
      totalChamadasIa: m.totalChamadasIa,
      custoEstimadoUsd: usd(m.custo),
      taxaCache: m.taxaCache,
      taxaARevisar: m.taxaARevisar,
    };
  };

  const listarContas = async (filtro: {
    periodo?: string;
    plano?: PlanoId;
    ordem: "uso" | "custo";
    pagina: number;
    tamanhoPagina: number;
  }) => {
    const periodo = periodoDe(agora, filtro.periodo);
    const base = await planos.listarContasDoAdmin({
      plano: filtro.plano,
      pagina: 1,
      tamanhoPagina: 10_000,
    });
    const enriquecidas = await Promise.all(
      base.linhas.map(async (c) => {
        const { uso, custo } = await usoDaConta(c.id, periodo);
        const { limite, personalizado } = await limiteEfetivoUsd(db, c.id, c.plano);
        return {
          ...c,
          usoDeIaNoMes: uso,
          custoDeIaNoMes: usd(custo),
          limiteDeGasto: usd(limite),
          limiteAtingido: custo >= limite,
          orcamentoPersonalizado: personalizado,
        };
      }),
    );
    const ordenadas = [...enriquecidas].sort((a, b) =>
      filtro.ordem === "custo"
        ? Number(b.custoDeIaNoMes) - Number(a.custoDeIaNoMes)
        : b.usoDeIaNoMes - a.usoDeIaNoMes,
    );
    const totalItens = ordenadas.length;
    const inicio = (filtro.pagina - 1) * filtro.tamanhoPagina;
    const linhas = ordenadas.slice(inicio, inicio + filtro.tamanhoPagina);
    return {
      linhas,
      pagina: filtro.pagina,
      tamanhoPagina: filtro.tamanhoPagina,
      totalItens,
      totalPaginas: Math.max(1, Math.ceil(totalItens / filtro.tamanhoPagina)),
    };
  };

  const detalheConta = async (contaId: string, periodoInformado?: string) => {
    const alvo = await contas.buscarConta(contaId);
    if (!alvo) throw new ContaNaoEncontrada();
    const periodo = periodoDe(agora, periodoInformado);
    const fim = fimDoPeriodo(periodo);
    const [plano, { uso, custo }, diario] = await Promise.all([
      planos.contaDoAdmin(contaId),
      usoDaConta(contaId, periodo),
      sql<{ dia: string; chamadas: number; custo: string }[]>`
        select (timezone('America/Sao_Paulo', em))::date::text as dia,
               count(*)::int as chamadas,
               coalesce(sum(custo_usd), 0)::text as custo
        from sugestao_ia.chamada
        where conta_id = ${contaId}
          and (timezone('America/Sao_Paulo', em))::date >= ${periodo}::date
          and (timezone('America/Sao_Paulo', em))::date < ${fim}::date
        group by 1
        order by 1
      `,
    ]);
    const { limite, personalizado } = await limiteEfetivoUsd(db, contaId, plano.plano);
    return {
      contaId: alvo.id,
      email: alvo.email,
      periodo,
      plano: plano.plano,
      origem: plano.origem,
      usoDeIaNoMes: uso,
      custoDeIaNoMes: usd(custo),
      limiteDeGasto: usd(limite),
      limiteAtingido: custo >= limite,
      orcamentoPersonalizado: personalizado,
      serieDiaria: diario.map((d) => ({
        dia: d.dia,
        chamadas: d.chamadas,
        custoUsd: usd(Number(d.custo)),
      })),
    };
  };

  const ajustarOrcamento = async (
    porContaId: string,
    contaId: string,
    limiteUsd: number | null,
  ) => {
    const alvo = await contas.buscarConta(contaId);
    if (!alvo) throw new ContaNaoEncontrada();
    const em = agora();
    await db.insert(eventoOrcamento).values({
      contaId,
      limiteUsd: limiteUsd == null ? null : String(limiteUsd),
      em,
      porContaId,
    });
    const plano = await planos.contaDoAdmin(contaId);
    const { limite, personalizado } = await limiteEfetivoUsd(db, contaId, plano.plano);
    const emails = await contas.emailsDe([porContaId]);
    return {
      contaId,
      limiteDeGasto: usd(limite),
      orcamentoPersonalizado: personalizado,
      ajustadoEm: em.toISOString(),
      ajustadoPor: emails.get(porContaId) ?? null,
    };
  };

  return { resumo, listarContas, detalheConta, ajustarOrcamento };
};

export type AdminUsoIa = ReturnType<typeof criarAdminUsoIa>;
