import { serve } from "@hono/node-server";
import postgres from "postgres";
import { criarApp } from "./app.ts";
import { aplicarMigracoes } from "./banco/migrar.ts";
import { carregarConfig } from "./config.ts";
import { criarLogger } from "./logs.ts";
import type { Dependencias } from "./modulo.ts";
import { modulos } from "./modulos.ts";

const config = carregarConfig(process.env);
const log = criarLogger(config.LOG_LEVEL);
// Cada módulo traduz o ambiente em portas reais e configuração; aqui só se juntam.
const portas = Object.assign({}, ...modulos.map((m) => m.portas?.(config, { log })));
const dependenciasDosModulos = Object.assign(
  {},
  ...modulos.map((m) => m.dependencias?.(config, { log, nucleo: config })),
);
const sql = postgres(config.DATABASE_URL);
await aplicarMigracoes(sql);
const app = criarApp({ sql, log, portas, ...dependenciasDosModulos } as Dependencias);

serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  log.info({ porta: port }, "api ouvindo");
});
