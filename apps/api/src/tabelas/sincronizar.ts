import type postgres from "postgres";
import { ZodError } from "zod";
import { enfileirarAvisosNovaVersao } from "../avisos/enfileirar.ts";
import type { Logger } from "../logs.ts";
import type { Portas } from "../portas.ts";
import { registrarAlertaOperacional } from "./alerta.ts";
import { gravarVersaoDeConsulta } from "./carregar-inicial.ts";
import { calcularDiffVersoes, persistirDiffVersao } from "./diff.ts";
import {
  type DadosVersaoReceita,
  esquemaVersaoReceita,
  type PortaReceita,
  type VersaoReceita,
} from "./porta-receita.ts";

const registrarEstado = async (
  sql: postgres.Sql,
  opcoes: {
    sucesso: boolean;
    codigoReceita?: string;
    erro?: string;
  },
) => {
  await sql`
    insert into tabelas.sincronizacao_estado (id)
    values (1)
    on conflict (id) do nothing
  `;
  if (opcoes.sucesso) {
    await sql`
      update tabelas.sincronizacao_estado
      set
        ultima_sucesso_em = now(),
        ultima_tentativa_em = now(),
        codigo_receita_consultado = ${opcoes.codigoReceita ?? null},
        ultimo_erro = null
      where id = 1
    `;
    return;
  }
  await sql`
    update tabelas.sincronizacao_estado
    set ultima_tentativa_em = now(), ultimo_erro = ${opcoes.erro ?? "erro desconhecido"}
    where id = 1
  `;
};

const vigenteAnterior = async (sql: postgres.Sql) => {
  const [linha] = await sql<{ id: string; codigo_receita: string }[]>`
    select id, codigo_receita from tabelas.versao where vigente order by sequencia desc limit 1
  `;
  return linha ?? null;
};

export type ResultadoSincronizacao =
  | { alterada: false; codigoReceita: string }
  | { alterada: true; versaoId: string; versaoAnteriorId: string | null };

export const executarSincronizacaoTabelas = async (
  sql: postgres.Sql,
  log: Logger,
  portaReceita: PortaReceita,
): Promise<ResultadoSincronizacao> => {
  let versaoReceita: VersaoReceita;
  try {
    const bruto = await portaReceita.obterVersao();
    versaoReceita = esquemaVersaoReceita.parse(bruto);
  } catch (erro) {
    const mensagem =
      erro instanceof ZodError
        ? `formato inesperado na resposta da Receita: ${erro.message}`
        : erro instanceof Error
          ? erro.message
          : "falha ao consultar a Receita";
    await registrarAlertaOperacional(sql, "formato_inesperado_receita", { mensagem });
    await registrarEstado(sql, { sucesso: false, erro: mensagem });
    log.error({ mensagem }, "sincronização das tabelas: formato inesperado da Receita");
    throw new Error(mensagem);
  }

  const anterior = await vigenteAnterior(sql);
  if (anterior && anterior.codigo_receita === versaoReceita.versaoDb) {
    await registrarEstado(sql, { sucesso: true, codigoReceita: versaoReceita.versaoDb });
    log.info({ codigoReceita: versaoReceita.versaoDb }, "sincronização das tabelas: sem alteração");
    return { alterada: false, codigoReceita: versaoReceita.versaoDb };
  }

  let dadosNovaVersao: DadosVersaoReceita;
  try {
    dadosNovaVersao = await portaReceita.obterDadosNovaVersao(versaoReceita);
  } catch (erro) {
    const mensagem =
      erro instanceof ZodError
        ? `formato inesperado nos dados da Receita: ${erro.message}`
        : erro instanceof Error
          ? erro.message
          : "falha ao baixar dados da Receita";
    await registrarAlertaOperacional(sql, "formato_inesperado_receita", { mensagem });
    await registrarEstado(sql, { sucesso: false, erro: mensagem });
    log.error({ mensagem }, "sincronização das tabelas: formato inesperado da Receita");
    throw new Error(mensagem);
  }

  const chaveOrigem = `rtc:${dadosNovaVersao.origem.tagOrigem}:${dadosNovaVersao.origem.commitOrigem}:${versaoReceita.versaoDb}`;
  const resultado = await gravarVersaoDeConsulta(
    sql,
    dadosNovaVersao.consulta,
    dadosNovaVersao.retratoMotor,
    {
      codigoReceita: versaoReceita.versaoDb,
      dataPublicacao: versaoReceita.dataVersaoDb,
      tagOrigem: dadosNovaVersao.origem.tagOrigem,
      commitOrigem: dadosNovaVersao.origem.commitOrigem,
      chaveOrigem,
    },
    { naoPublicarAvisos: true },
  );

  if (resultado.criada && anterior) {
    const resumo = await calcularDiffVersoes(sql, anterior.id, resultado.versaoId);
    await persistirDiffVersao(sql, anterior.id, resultado.versaoId, resumo);
    await enfileirarAvisosNovaVersao(sql, {
      versaoNovaId: resultado.versaoId,
      versaoAnteriorId: anterior.id,
    });
    await registrarAlertaOperacional(sql, "nova_versao_tabelas", {
      versaoNovaId: resultado.versaoId,
      versaoAnteriorId: anterior.id,
      codigoReceita: versaoReceita.versaoDb,
    });
  }

  await registrarEstado(sql, { sucesso: true, codigoReceita: versaoReceita.versaoDb });
  log.info(
    {
      codigoReceita: versaoReceita.versaoDb,
      criada: resultado.criada,
      versaoId: resultado.versaoId,
    },
    "sincronização das tabelas concluída",
  );

  if (!resultado.criada) {
    return { alterada: false, codigoReceita: versaoReceita.versaoDb };
  }

  return {
    alterada: true,
    versaoId: resultado.versaoId,
    versaoAnteriorId: anterior?.id ?? null,
  };
};

export const executarSincronizacaoComPortas = async (
  sql: postgres.Sql,
  log: Logger,
  portas: Portas,
): Promise<ResultadoSincronizacao> => {
  if (!portas.receita) {
    throw new Error("porta da Receita não configurada");
  }
  try {
    return await executarSincronizacaoTabelas(sql, log, portas.receita);
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "falha na sincronização das tabelas";
    await registrarAlertaOperacional(sql, "falha_sincronizacao_tabelas", { mensagem });
    throw erro;
  }
};
