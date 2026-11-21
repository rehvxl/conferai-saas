import { execFileSync } from "node:child_process";

// O limite de tentativas (cadastro: 5 por IP por hora) mora no Postgres do compose, que sobrevive entre
// rodadas: sem zerar, a segunda rodada na mesma hora recebia 429 nos cadastros de 127.0.0.1. Roda depois
// dos `webServer`, que já aplicaram as migrations.
export default () => {
  execFileSync(
    "node",
    [
      "--input-type=module",
      "-e",
      'const sql = (await import("postgres")).default(process.env.DATABASE_URL); await sql`delete from contas.tentativa_acesso`; await sql.end();',
    ],
    {
      cwd: "../api",
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL:
          process.env.DATABASE_URL ?? "postgres://conferai:conferai@localhost:5432/conferai",
      },
    },
  );
};
