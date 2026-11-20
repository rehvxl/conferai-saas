import { serve } from "@hono/node-server";
import postgres from "postgres";
import { criarApp } from "./app.ts";
import { carregarConfig } from "./config.ts";
import { criarLogger } from "./logs.ts";

const config = carregarConfig(process.env);
const log = criarLogger(config.LOG_LEVEL);
const app = criarApp({ sql: postgres(config.DATABASE_URL), log, portas: {} });

serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  log.info({ porta: port }, "api ouvindo");
});
