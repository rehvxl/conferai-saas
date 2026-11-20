import { serve } from "@hono/node-server";
import postgres from "postgres";
import { criarApp } from "./app.ts";
import { aplicarMigracoes } from "./banco/migrar.ts";
import { carregarConfig } from "./config.ts";
import { criarLogger } from "./logs.ts";

const config = carregarConfig(process.env);
const log = criarLogger(config.LOG_LEVEL);
const sql = postgres(config.DATABASE_URL);
await aplicarMigracoes(sql);
const app = criarApp({ sql, log, portas: {} });

serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  log.info({ porta: port }, "api ouvindo");
});
