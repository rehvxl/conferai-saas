import type postgres from "postgres";
import type { Logger } from "../logs.ts";
import type { Modulo } from "../modulo.ts";
import { modulos } from "../modulos.ts";
import type { Portas } from "../portas.ts";
import { concluirJob, falharJob, type JobReservado, reservarProximo } from "./fila.ts";

export const executarJobReservado = async (
  sql: postgres.Sql,
  log: Logger,
  portas: Portas,
  job: JobReservado,
  lista: readonly Modulo[] = modulos,
) => {
  // Cada módulo declara os tipos de job que executa (`worker.jobs` do `modulo.ts` dele).
  const executar = lista.find((m) => m.worker?.jobs?.[job.tipo])?.worker?.jobs?.[job.tipo];
  if (!executar) throw new Error(`tipo de job desconhecido: ${job.tipo}`);
  await executar({ sql, log, portas, job });
};

export const processarProximoJob = async (
  sql: postgres.Sql,
  log: Logger,
  portas: Portas,
  reservadoPor: string,
  lista: readonly Modulo[] = modulos,
) => {
  const job = await reservarProximo(sql, reservadoPor);
  if (!job) return false;

  try {
    await executarJobReservado(sql, log, portas, job, lista);
    await concluirJob(sql, job.id);
    log.info({ jobId: job.id, tipo: job.tipo }, "job concluído");
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "falha ao processar job";
    await falharJob(sql, job.id, mensagem, job.tentativas);
    log.error({ jobId: job.id, tipo: job.tipo, err: mensagem }, "job falhou");
  }

  return true;
};
