import type postgres from "postgres";

export type JobReservado = {
  id: string;
  tipo: string;
  payload: unknown;
  tentativas: number;
  maxTentativas: number;
};

const backoffSegundos = (tentativas: number) =>
  Math.min(3600, 60 * 2 ** Math.max(0, tentativas - 1));

export const enfileirar = async (
  sql: postgres.Sql,
  opcoes: { tipo: string; payload?: unknown; agendadoPara?: Date; maxTentativas?: number },
) => {
  const [job] = await sql<{ id: string }[]>`
    insert into jobs.fila_job (tipo, payload, agendado_para, max_tentativas)
    values (
      ${opcoes.tipo},
      ${JSON.stringify(opcoes.payload ?? {})}::jsonb,
      ${opcoes.agendadoPara ?? sql`now()`},
      ${opcoes.maxTentativas ?? 5}
    )
    returning id
  `;
  return job?.id ?? "";
};

export const haJobPendente = async (sql: postgres.Sql, tipo: string) => {
  const [linha] = await sql<{ existe: boolean }[]>`
    select exists (
      select 1 from jobs.fila_job
      where tipo = ${tipo} and status in ('pendente', 'processando')
    ) as existe
  `;
  return linha?.existe ?? false;
};

export const reservarProximo = async (
  sql: postgres.Sql,
  reservadoPor: string,
): Promise<JobReservado | null> =>
  sql.begin(async (tx) => {
    const [job] = await tx<JobReservado[]>`
      select id, tipo, payload, tentativas, max_tentativas
      from jobs.fila_job
      where status = 'pendente'
        and agendado_para <= now()
      order by agendado_para, criado_em
      for update skip locked
      limit 1
    `;
    if (!job) return null;

    await tx`
      update jobs.fila_job
      set status = 'processando', reservado_em = now(), reservado_por = ${reservadoPor}
      where id = ${job.id}
    `;
    return job;
  });

export const concluirJob = async (sql: postgres.Sql, jobId: string) => {
  await sql`
    update jobs.fila_job
    set status = 'concluido', concluido_em = now(), reservado_em = null, reservado_por = null
    where id = ${jobId}
  `;
};

export const atualizarPayload = async (sql: postgres.Sql, jobId: string, payload: unknown) => {
  await sql`
    update jobs.fila_job
    set payload = ${JSON.stringify(payload)}::jsonb
    where id = ${jobId}
  `;
};

export const obterJob = async (sql: postgres.Sql, jobId: string) => {
  const [job] = await sql<
    {
      id: string;
      tipo: string;
      payload: unknown;
      status: string;
      criadoEm: Date;
      concluidoEm: Date | null;
    }[]
  >`
    select id, tipo, payload, status, criado_em as "criadoEm", concluido_em as "concluidoEm"
    from jobs.fila_job
    where id = ${jobId}
  `;
  return job ?? null;
};

export const jobClassificarTodosAtivo = async (
  sql: postgres.Sql,
  contaId: string,
  empresaId: string,
) => {
  const [job] = await sql<{ id: string }[]>`
    select id
    from jobs.fila_job
    where tipo = 'classificar_todos'
      and status in ('pendente', 'processando')
      and payload->>'contaId' = ${contaId}
      and payload->>'empresaId' = ${empresaId}
    order by criado_em
    limit 1
  `;
  return job?.id ?? null;
};

export const falharJob = async (
  sql: postgres.Sql,
  jobId: string,
  erro: string,
  tentativas: number,
) => {
  const proxima = new Date(Date.now() + backoffSegundos(tentativas) * 1000);
  await sql`
    update jobs.fila_job
    set
      status = case when ${tentativas + 1} >= max_tentativas then 'falhou' else 'pendente' end,
      tentativas = ${tentativas + 1},
      ultimo_erro = ${erro},
      agendado_para = ${proxima.toISOString()}::timestamptz,
      reservado_em = null,
      reservado_por = null
    where id = ${jobId}
  `;
};
