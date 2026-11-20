import postgres from "postgres";
import { processarProximoJob } from "../fila/executar.ts";
import { criarLogger } from "../logs.ts";
import type { Portas } from "../portas.ts";
import { criarPortaReceitaHttp } from "../tabelas/porta-receita.ts";
import { enfileirarSincronizacaoDiariaSeNecessario, iniciarAgendamentoDiario } from "./agendar.ts";
import { carregarConfigWorker } from "./config.ts";

const config = carregarConfigWorker(process.env);
const log = criarLogger(config.LOG_LEVEL).child({ servico: "worker", workerId: config.WORKER_ID });
const sql = postgres(config.DATABASE_URL, { max: 4 });

const portas: Portas = {
  email: { enviar: async () => {} },
  receita: criarPortaReceitaHttp(config.RECEITA_BASE_URL),
};

const pararAgendamento = iniciarAgendamentoDiario(config.SINCRONIZACAO_CRON_UTC_HORA, async () => {
  await enfileirarSincronizacaoDiariaSeNecessario(sql);
  log.info("sincronização diária das tabelas enfileirada");
});

let ativo = true;

const loop = async () => {
  while (ativo) {
    const processou = await processarProximoJob(sql, log, portas, config.WORKER_ID);
    if (!processou) {
      await new Promise((resolve) => setTimeout(resolve, config.WORKER_POLL_MS));
    }
  }
};

const encerrar = async () => {
  ativo = false;
  pararAgendamento();
  await sql.end();
};

process.on("SIGINT", () => {
  encerrar()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
});
process.on("SIGTERM", () => {
  encerrar()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
});

log.info({ workerId: config.WORKER_ID }, "worker iniciado");
loop().catch((erro) => {
  log.fatal({ err: erro instanceof Error ? erro.message : erro }, "worker encerrado com erro");
  process.exit(1);
});
