import type {
  ProgressoClassificarTodos,
  TarefaClassificarTodos,
  VersaoDaClassificacao,
} from "@conferai/contratos";
import type postgres from "postgres";
import { carregarConfig } from "../config.ts";
import { atualizarPayload, type JobReservado, obterJob } from "../fila/fila.ts";
import type { Logger } from "../logs.ts";
import { montarContexto, type ServicosDosModulos } from "../modulo.ts";
import { modulos } from "../modulos.ts";
import { LimiteDoPlanoAtingido } from "../planos/index.ts";
import type { Portas } from "../portas.ts";
import { OrcamentoDeIaAtingido } from "../sugestao-ia/erros.ts";
import { ItemJaClassificado, ItemSemCodigo } from "./erros.ts";

export const TIPO_JOB_CLASSIFICAR_TODOS = "classificar_todos";

type Parada = NonNullable<TarefaClassificarTodos["parada"]>;

export type PayloadClassificarTodos = {
  contaId: string;
  empresaId: string;
  versao: VersaoDaClassificacao;
  itemIds: string[];
  indice: number;
  progresso: ProgressoClassificarTodos;
  parada: Parada | null;
  atualizadaEm: string;
};

export const progressoVazio = (total: number): ProgressoClassificarTodos => ({
  total,
  feitos: 0,
  sugeridos: 0,
  aRevisar: 0,
  semVaga: 0,
  erros: 0,
  pendentes: total,
});

const criarServicos = (
  sql: postgres.Sql,
  log: Logger,
  portasWorker: Portas,
): ServicosDosModulos => {
  const config = carregarConfig({
    DATABASE_URL: process.env.DATABASE_URL ?? "postgres://localhost/test",
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "x".repeat(32),
    ...process.env,
  });
  const portas = Object.assign(
    {},
    ...modulos.map((m) => m.portas?.(config, { log })),
    portasWorker,
  );
  const dependencias = {
    sql,
    log,
    portas,
    ...Object.assign({}, ...modulos.map((m) => m.dependencias?.(config, { log, nucleo: config }))),
  };
  return montarContexto(dependencias, modulos).servicos;
};

const instante = (valor: Date | string) =>
  (valor instanceof Date ? valor : new Date(valor)).toISOString();

const paraTarefa = (
  job: NonNullable<Awaited<ReturnType<typeof obterJob>>>,
  payload: PayloadClassificarTodos,
): TarefaClassificarTodos => ({
  id: job.id,
  status: job.status as TarefaClassificarTodos["status"],
  versao: payload.versao,
  progresso: payload.progresso,
  parada: payload.parada,
  iniciadaEm: instante(job.criadoEm),
  atualizadaEm: payload.atualizadaEm,
  concluidaEm: job.concluidoEm ? instante(job.concluidoEm) : null,
});

export const lerTarefaClassificarTodos = async (
  sql: postgres.Sql,
  contaId: string,
  empresaId: string,
  tarefaId: string,
): Promise<TarefaClassificarTodos | null> => {
  const job = await obterJob(sql, tarefaId);
  if (!job || job.tipo !== TIPO_JOB_CLASSIFICAR_TODOS) return null;
  const payload = job.payload as PayloadClassificarTodos;
  if (payload.contaId !== contaId || payload.empresaId !== empresaId) return null;
  return paraTarefa(job, payload);
};

export const executarClassificarTodos = async ({
  sql,
  log,
  portas,
  job,
}: {
  sql: postgres.Sql;
  log: Logger;
  portas: Portas;
  job: JobReservado;
}) => {
  const payload = job.payload as PayloadClassificarTodos;
  const servicos = criarServicos(sql, log, portas);
  const { classificacao } = servicos;

  const salvar = async (atual: PayloadClassificarTodos) => {
    atual.atualizadaEm = new Date().toISOString();
    await atualizarPayload(sql, job.id, atual);
  };

  const atual: PayloadClassificarTodos = structuredClone(payload);
  for (let i = atual.indice; i < atual.itemIds.length; i++) {
    const itemId = atual.itemIds[i] ?? "";
    try {
      const resultado = await classificacao.pedir(atual.contaId, atual.empresaId, itemId);
      atual.progresso.feitos++;
      if (resultado.aRevisar) atual.progresso.aRevisar++;
      else atual.progresso.sugeridos++;
    } catch (erro) {
      if (erro instanceof LimiteDoPlanoAtingido) {
        const pendentes = atual.itemIds.length - i;
        atual.progresso.semVaga++;
        atual.progresso.pendentes = pendentes;
        atual.parada = { motivo: "limite_do_plano", pendentes };
        atual.indice = i;
        await salvar(atual);
        return;
      }
      if (erro instanceof OrcamentoDeIaAtingido) {
        const pendentes = atual.itemIds.length - i;
        atual.progresso.pendentes = pendentes;
        atual.parada = { motivo: "orcamento_de_ia", pendentes };
        atual.indice = i;
        await salvar(atual);
        return;
      }
      if (erro instanceof ItemJaClassificado || erro instanceof ItemSemCodigo) {
        atual.progresso.erros++;
      } else {
        throw erro;
      }
    }
    atual.indice = i + 1;
    atual.progresso.pendentes = atual.itemIds.length - atual.indice;
    await salvar(atual);
  }

  atual.progresso.pendentes = 0;
  await salvar(atual);
  log.info(
    {
      jobId: job.id,
      empresaId: atual.empresaId,
      feitos: atual.progresso.feitos,
      parada: atual.parada?.motivo ?? null,
    },
    "classificar_todos concluído",
  );
};
