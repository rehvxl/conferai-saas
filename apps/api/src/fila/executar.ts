import type postgres from "postgres";
import type { Logger } from "../logs.ts";
import type { Portas } from "../portas.ts";
import { executarSincronizacaoComPortas } from "../tabelas/sincronizar.ts";
import { concluirJob, falharJob, type JobReservado, reservarProximo } from "./fila.ts";

export const executarJobReservado = async (
  sql: postgres.Sql,
  log: Logger,
  portas: Portas,
  job: JobReservado,
) => {
  switch (job.tipo) {
    case "sincronizar_tabelas":
      await executarSincronizacaoComPortas(sql, log, portas);
      return;
    default:
      throw new Error(`tipo de job desconhecido: ${job.tipo}`);
  }
};

export const processarProximoJob = async (
  sql: postgres.Sql,
  log: Logger,
  portas: Portas,
  reservadoPor: string,
) => {
  const job = await reservarProximo(sql, reservadoPor);
  if (!job) return false;

  try {
    await executarJobReservado(sql, log, portas, job);
    await concluirJob(sql, job.id);
    log.info({ jobId: job.id, tipo: job.tipo }, "job concluído");
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "falha ao processar job";
    await falharJob(sql, job.id, mensagem, job.tentativas);
    log.error({ jobId: job.id, tipo: job.tipo, err: mensagem }, "job falhou");
  }

  return true;
};
