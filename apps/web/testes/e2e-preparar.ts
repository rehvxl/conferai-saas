import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import {
  CHAVE_DO_STRIPE,
  iniciarStripeFalso,
  PORTA_DO_STRIPE,
  PRECO_PRO,
  SEGREDO_DO_WEBHOOK,
  URL_DO_STRIPE,
} from "./stripe-falso";

// Sobe a pilha real das telas de tabelas: Postgres de teste, carga inicial da Versão oficial (a mesma
// do ambiente), a API e o `next start` (que precisa do `next build` feito). Um segundo `next start`
// aponta para uma API que não existe, para conferir o estado de erro de verdade.
export const PORTA_DA_API = 62012;
export const PORTA_DA_WEB = 62013;
export const PORTA_DA_WEB_SEM_API = 62014;

// Configuração obrigatória da API (contas). O e2e de Plano e uso e o de Contas e Planos entram pela API e
// usam sessão; quem se cadastra com EMAIL_DO_DONO é o dono do produto (ADMIN_EMAILS).
const SEGREDO_DE_TESTE = "segredo-do-e2e-de-tabelas-0123456789abcdef";
export const EMAIL_DO_DONO = "dono@e2e.teste";

const raiz = resolve(__dirname, "../../..");
const bancoOficial = resolve(raiz, "packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db");

const subir = (bin: string, args: string[], cwd: string, env: Record<string, string>) =>
  spawn(bin, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: "ignore",
    detached: true,
  });

// Sem isso, um serviço alheio na mesma porta responderia pelo nosso e o teste passaria no alvo errado.
const exigirPortaLivre = (porta: number) =>
  new Promise<void>((ok, falha) => {
    const servidor = createServer();
    servidor.once("error", () =>
      falha(new Error(`Porta ${porta} ocupada: o e2e precisa dela livre.`)),
    );
    servidor.listen(porta, () => servidor.close(() => ok()));
  });

const aguardar = async (url: string) => {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Não subiu a tempo: ${url}`);
};

export default async function preparar() {
  if (!existsSync(bancoOficial)) {
    throw new Error(
      "Banco oficial ausente. Rode `pnpm --filter @conferai/motor exec bash oraculo/construir-jar.sh` (Java 25).",
    );
  }
  for (const porta of [PORTA_DA_API, PORTA_DA_WEB, PORTA_DA_WEB_SEM_API, PORTA_DO_STRIPE]) {
    await exigirPortaLivre(porta);
  }
  const pg = await new PostgreSqlContainer("postgres:17").start();
  // Os testes alcançam o banco por `docker exec`, para plantar o que ainda não tem rota (consumo do mês,
  // e-mail confirmado: o e-mail não é entregue aqui).
  process.env.E2E_POSTGRES = pg.getId();
  process.env.E2E_POSTGRES_USUARIO = pg.getUsername();
  process.env.E2E_POSTGRES_BANCO = pg.getDatabase();
  const stripe = await iniciarStripeFalso();
  const filhos: ChildProcess[] = [];
  const encerrar = async () => {
    stripe.close();
    for (const f of filhos) {
      try {
        if (f.pid) process.kill(-f.pid, "SIGTERM");
      } catch {
        // já saiu
      }
    }
    await pg.stop();
  };
  try {
    const DATABASE_URL = pg.getConnectionUri();
    execFileSync("pnpm", ["--filter", "@conferai/api", "tabelas:carregar-inicial"], {
      cwd: raiz,
      env: {
        ...process.env,
        DATABASE_URL,
        BETTER_AUTH_SECRET: SEGREDO_DE_TESTE,
        ORACULO_DB: bancoOficial,
      },
      stdio: "pipe",
    });
    const api = resolve(raiz, "apps/api");
    const web = resolve(raiz, "apps/web");
    filhos.push(
      subir(resolve(api, "node_modules/.bin/tsx"), ["src/main.ts"], api, {
        DATABASE_URL,
        BETTER_AUTH_SECRET: SEGREDO_DE_TESTE,
        API_URL: `http://localhost:${PORTA_DA_API}`,
        WEB_URL: `http://localhost:${PORTA_DA_WEB}`,
        PORT: String(PORTA_DA_API),
        LOG_LEVEL: "silent",
        SMTP_URL: "smtp://127.0.0.1:1",
        ADMIN_EMAILS: EMAIL_DO_DONO,
        // Stripe de mentira local: nada vai ao Stripe de verdade.
        STRIPE_SECRET_KEY: CHAVE_DO_STRIPE,
        STRIPE_WEBHOOK_SECRET: SEGREDO_DO_WEBHOOK,
        STRIPE_PRECO_PRO: PRECO_PRO,
        STRIPE_API_URL: URL_DO_STRIPE,
      }),
      subir(resolve(web, "node_modules/.bin/next"), ["start", "-p", String(PORTA_DA_WEB)], web, {
        API_URL: `http://localhost:${PORTA_DA_API}`,
        WEB_URL: `http://localhost:${PORTA_DA_WEB}`,
      }),
      subir(
        resolve(web, "node_modules/.bin/next"),
        ["start", "-p", String(PORTA_DA_WEB_SEM_API)],
        web,
        // Porta onde ninguém escuta: a API "caiu".
        { API_URL: "http://localhost:1" },
      ),
    );
    await aguardar(`${URL_DO_STRIPE}/registro`);
    await aguardar(`http://localhost:${PORTA_DA_API}/tabelas/versoes`);
    await aguardar(`http://localhost:${PORTA_DA_WEB}/tabelas/versoes`);
    await aguardar(`http://localhost:${PORTA_DA_WEB_SEM_API}/tabelas/versoes`);
  } catch (e) {
    await encerrar();
    throw e;
  }
  return encerrar;
}
