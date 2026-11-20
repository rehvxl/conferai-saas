import { existsSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";
import { aplicarMigracoes } from "../src/banco/migrar.ts";
import { carregarConfig } from "../src/config.ts";
import { carregarVersaoOficial } from "../src/tabelas/carregar-inicial.ts";

const config = carregarConfig(process.env);

const padrao = resolve(
  import.meta.dirname,
  "../../../packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db",
);
const caminhoDb = process.env.ORACULO_DB ?? process.argv[2] ?? padrao;

if (!existsSync(caminhoDb)) {
  console.error(
    `Banco oficial não encontrado em ${caminhoDb}. Rode antes: pnpm --filter @conferai/motor oraculo/construir-jar.sh (ou ORACULO_DB=...).`,
  );
  process.exit(1);
}

const sql = postgres(config.DATABASE_URL);
await aplicarMigracoes(sql);
const resultado = await carregarVersaoOficial(sql, caminhoDb);
await sql.end();

console.log(
  resultado.criada
    ? `Versão criada: ${resultado.rotulo} (${resultado.versaoId})`
    : `Versão já existia (idempotente): ${resultado.rotulo} (${resultado.versaoId})`,
);
