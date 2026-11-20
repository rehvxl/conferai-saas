import { randomUUID } from "node:crypto";
import { Writable } from "node:stream";
import postgres from "postgres";
import { inject } from "vitest";
import { criarApp } from "../../src/app.ts";
import { aplicarMigracoes } from "../../src/banco/migrar.ts";
import { criarLogger } from "../../src/logs.ts";
import type { Portas } from "../../src/portas.ts";

// Monta o app real sobre um Postgres de verdade (banco exclusivo do arquivo de teste) e fakes das portas externas.
// Chame no `beforeAll` e feche no `afterAll`.
export const criarHarness = async (fakes: Partial<Portas> = {}) => {
  const urlAdmin = inject("urlBancoAdmin");
  const admin = postgres(urlAdmin);
  const banco = `teste_${randomUUID().replaceAll("-", "")}`;
  await admin.unsafe(`create database ${banco}`);
  await admin.end();

  const url = new URL(urlAdmin);
  url.pathname = `/${banco}`;
  const sql = postgres(url.toString());
  await aplicarMigracoes(sql);

  const linhasDeLog: string[] = [];
  const destino = new Writable({
    write(chunk, _enc, cb) {
      linhasDeLog.push(String(chunk));
      cb();
    },
  });
  const log = criarLogger("info", destino);

  // Portas ainda não existem: cada ticket acrescenta o seu fake aqui.
  const app = criarApp({ sql, log, portas: { ...fakes } });

  return {
    app,
    sql,
    logs: () => linhasDeLog.flatMap((l) => l.split("\n").filter(Boolean)).map((l) => JSON.parse(l)),
    encerrar: () => sql.end(),
  };
};
