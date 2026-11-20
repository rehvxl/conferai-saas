import { existsSync } from "node:fs";
import { caminhoManifesto, lerManifestoLocal } from "@conferai/corpus";
import postgres from "postgres";
import { aplicarMigracoes } from "../src/banco/migrar.ts";
import { carregarManifestoNoBanco } from "../src/corpus/persistir.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL (ex.: postgres://conferai:conferai@localhost:5432/conferai)");
  process.exit(1);
}

if (!existsSync(caminhoManifesto)) {
  console.error("Manifesto ausente. Rode `pnpm --filter @conferai/corpus ingestir` antes.");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });
try {
  await aplicarMigracoes(sql);
  await sql.unsafe("set search_path to corpus, public");
  const manifesto = await lerManifestoLocal();
  await carregarManifestoNoBanco(sql, manifesto);
  console.log(
    `Carregados ${manifesto.documentos.length} documento(s) e ${manifesto.trechos.length} trecho(s).`,
  );
} finally {
  await sql.end();
}
