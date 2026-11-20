import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { caminhoManifesto, lerManifestoLocal } from "@conferai/corpus";
import postgres from "postgres";
import { inject } from "vitest";
import { aplicarMigracoes } from "../../../src/banco/migrar.ts";
import { carregarManifestoNoBanco } from "../../../src/corpus/persistir.ts";

export const criarBancoCorpus = async () => {
  if (!existsSync(caminhoManifesto)) {
    throw new Error(
      "Manifesto ausente. Rode `pnpm --filter @conferai/corpus ingestir` antes dos testes.",
    );
  }

  const urlAdmin = inject("urlBancoAdmin");
  const admin = postgres(urlAdmin);
  const banco = `corpus_${randomUUID().replaceAll("-", "")}`;
  await admin.unsafe(`create database ${banco}`);
  await admin.end();

  const url = new URL(urlAdmin);
  url.pathname = `/${banco}`;
  const sql = postgres(url.toString());

  await aplicarMigracoes(sql);
  await sql.unsafe("set search_path to corpus, public");
  await carregarManifestoNoBanco(sql, await lerManifestoLocal());

  return { sql, encerrar: () => sql.end() };
};
