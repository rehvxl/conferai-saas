import postgres from "postgres";
import { aplicarMigracoes } from "../src/banco/migrar.ts";
import { carregarConfig } from "../src/config.ts";

const config = carregarConfig(process.env);
const sql = postgres(config.DATABASE_URL);
await aplicarMigracoes(sql);
await sql.end();
console.log("Migrações aplicadas.");
