import { randomUUID } from "node:crypto";
import type { SugestaoClassificacao } from "@conferai/contratos";
import { and, eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import type { Logger } from "../logs.ts";
import { inicioDoMes } from "../periodo.ts";
import type { Planos } from "../planos/index.ts";
import { VersaoTabelasNaoEncontrada } from "../tabelas/erros.ts";
import type { Tabelas } from "../tabelas/servico.ts";
import { LIMIAR_CONFIANCA_PADRAO } from "./configuracao.ts";
import { baseLegalDaSaida, buscarContextoLegal, listarCandidatosCClassTrib } from "./contexto.ts";
import { OrcamentoDeIaAtingido } from "./erros.ts";
import { hashEntrada } from "./hash-entrada.ts";
import { limiteEfetivoUsd } from "./orcamento.ts";
import type { PortaModeloIA } from "./porta-modelo-ia.ts";
import { cacheEntrada, chamada, orcamentoMensal } from "./schema.ts";
import { validarSaida } from "./validacao.ts";

type Db = ReturnType<typeof drizzle>;

export type ItemSugestao = {
  descricao: string;
  ncm?: string;
  nbs?: string;
  unidade?: string;
};

export type DependenciasSugestaoIa = {
  sql: postgres.Sql;
  db: Db;
  log: Logger;
  tabelas: Tabelas;
  planos: Pick<Planos, "planoEUso">;
  modeloIA: PortaModeloIA;
  limiarConfianca?: number;
  agora?: () => Date;
};

export const criarSugestaoIa = ({
  sql,
  db,
  log,
  tabelas,
  planos,
  modeloIA,
  limiarConfianca = LIMIAR_CONFIANCA_PADRAO,
  agora = () => new Date(),
}: DependenciasSugestaoIa) => {
  const periodoAtual = () => inicioDoMes(agora());

  const custoDoMes = async (contaId: string) => {
    const periodo = periodoAtual();
    const [linha] = await db
      .select({ custo: orcamentoMensal.custoUsd })
      .from(orcamentoMensal)
      .where(and(eq(orcamentoMensal.contaId, contaId), eq(orcamentoMensal.periodo, periodo)));
    return Number(linha?.custo ?? 0);
  };

  const exigirOrcamento = async (contaId: string, custoPrevisto: number) => {
    const { plano } = await planos.planoEUso(contaId);
    const { limite } = await limiteEfetivoUsd(db, contaId, plano);
    const usado = await custoDoMes(contaId);
    if (usado + custoPrevisto > limite) throw new OrcamentoDeIaAtingido(plano, limite, usado);
  };

  const registrarCusto = async (
    contaId: string,
    hash: string,
    modelo: string,
    tokensEntrada: number,
    tokensSaida: number,
    custoUsd: number,
  ) => {
    const periodo = periodoAtual();
    await sql`
      insert into sugestao_ia.orcamento_mensal (conta_id, periodo, custo_usd)
      values (${contaId}, ${periodo}, ${String(custoUsd)}::numeric)
      on conflict (conta_id, periodo) do update
      set custo_usd = orcamento_mensal.custo_usd + excluded.custo_usd
    `;
    await db.insert(chamada).values({
      id: randomUUID(),
      contaId,
      hashEntrada: hash,
      modelo,
      tokensEntrada: String(tokensEntrada),
      tokensSaida: String(tokensSaida),
      custoUsd: String(custoUsd),
    });
  };

  const sugerirClassificacao = async (
    params: {
      contaId: string;
      empresaAtendidaId: string;
      item: ItemSugestao;
      versaoTabelasId: string;
    },
    opcoes?: { ignorarOrcamento?: boolean; registrarCusto?: boolean },
  ): Promise<SugestaoClassificacao> => {
    void params.empresaAtendidaId;
    const deveRegistrarCusto = opcoes?.registrarCusto !== false;
    try {
      await tabelas.resolverVersao({ versaoId: params.versaoTabelasId });
    } catch {
      throw new VersaoTabelasNaoEncontrada();
    }

    const hash = hashEntrada({
      descricao: params.item.descricao,
      ncm: params.item.ncm,
      nbs: params.item.nbs,
      versaoTabelasId: params.versaoTabelasId,
    });

    const [emCache] = await db
      .select({ resultado: cacheEntrada.resultado })
      .from(cacheEntrada)
      .where(eq(cacheEntrada.hash, hash));

    if (emCache?.resultado) {
      const salvo = emCache.resultado as SugestaoClassificacao;
      log.info({ hash, contaId: params.contaId, modelo: salvo.modelo, cache: true }, "sugestao_ia");
      return salvo;
    }

    const candidatos = await listarCandidatosCClassTrib(
      sql,
      params.versaoTabelasId,
      params.item.ncm,
      params.item.nbs,
    );
    const candidatosIniciais = candidatos.map((c) => c.codigo);
    const { trechos, trechosNoPrompt } = await buscarContextoLegal(
      sql,
      params.item.descricao,
      params.item.ncm,
      candidatosIniciais,
    );

    if (!opcoes?.ignorarOrcamento) await exigirOrcamento(params.contaId, 0.001);

    const chamadaModelo = await modeloIA.sugerir({
      descricao: params.item.descricao,
      ncm: params.item.ncm,
      nbs: params.item.nbs,
      unidade: params.item.unidade,
      versaoTabelasId: params.versaoTabelasId,
      trechosLegais: trechosNoPrompt,
      candidatosCClassTrib: candidatos,
    });

    const { aRevisar, motivos } = await validarSaida(chamadaModelo, {
      sql,
      versaoTabelasId: params.versaoTabelasId,
      ncm: params.item.ncm ?? chamadaModelo.ncm,
      nbs: params.item.nbs ?? chamadaModelo.nbs,
      trechosRecuperados: trechos,
      candidatosCClassTrib: new Set(candidatos.map((c) => c.codigo)),
      limiarConfianca,
    });

    const resultado: SugestaoClassificacao = {
      ...(chamadaModelo.ncm ? { ncm: chamadaModelo.ncm } : {}),
      ...(chamadaModelo.nbs ? { nbs: chamadaModelo.nbs } : {}),
      cst: chamadaModelo.cst,
      cClassTrib: chamadaModelo.cClassTrib,
      confianca: chamadaModelo.confianca,
      justificativa: chamadaModelo.justificativa,
      baseLegal: baseLegalDaSaida(chamadaModelo.fundamentos, trechos),
      aRevisar,
      ...(aRevisar && { motivoRevisao: motivos.join("; ") }),
      versaoTabelasId: params.versaoTabelasId,
      origem: "ia",
      modelo: chamadaModelo.modelo,
      custoEstimadoUsd: chamadaModelo.custoEstimadoUsd,
    };

    await db.insert(cacheEntrada).values({ hash, resultado }).onConflictDoNothing();
    if (deveRegistrarCusto) {
      await registrarCusto(
        params.contaId,
        hash,
        chamadaModelo.modelo,
        chamadaModelo.tokensEntrada,
        chamadaModelo.tokensSaida,
        chamadaModelo.custoEstimadoUsd,
      );
    }

    log.info(
      {
        hash,
        contaId: params.contaId,
        modelo: chamadaModelo.modelo,
        tokensEntrada: chamadaModelo.tokensEntrada,
        tokensSaida: chamadaModelo.tokensSaida,
        custoUsd: chamadaModelo.custoEstimadoUsd,
      },
      "sugestao_ia",
    );

    return resultado;
  };

  return { sugerirClassificacao, custoDoMes };
};

export type SugestaoIa = ReturnType<typeof criarSugestaoIa>;
