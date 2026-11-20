import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer as criarServidorHttp, type Server } from "node:http";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import {
  PORTA_DA_API,
  PORTA_DA_FONTE_CNPJ,
  PORTA_DA_WEB,
  PORTA_DA_WEB_SEM_API,
  PORTA_DO_STRIPE,
} from "./e2e-portas";
import {
  CHAVE_DO_STRIPE,
  iniciarStripeFalso,
  PRECO_PRO,
  SEGREDO_DO_WEBHOOK,
  URL_DO_STRIPE,
} from "./stripe-falso";

// Sobe a pilha real das telas de tabelas: Postgres de teste, carga inicial da Versão oficial (a mesma
// do ambiente), a API e o `next start` (que precisa do `next build` feito). Um segundo `next start`
// aponta para uma API que não existe, para conferir o estado de erro de verdade.

// CNPJs que a fonte pública simulada conhece (todos com dígitos verificadores válidos). O resto é "não
// encontrado"; `INDISPONIVEL` responde 503 como a fonte fora do ar.
export const CNPJS_DA_FONTE = {
  ativo: "11222333000181",
  baixado: "11444777000161",
  alfanumerico: "12ABC34501DE35",
  outroAtivo: "55566677000183",
  indisponivel: "11222333000262",
};

const dadosDaFonte = (razao: string, situacao = "ATIVA", simples = false) => ({
  razao_social: razao,
  nome_fantasia: "",
  cnae_fiscal: 4691500,
  municipio: "RIBEIRAO PRETO",
  uf: "SP",
  descricao_situacao_cadastral: situacao,
  opcao_pelo_simples: simples,
});

const respostasDaFonte: Record<string, ReturnType<typeof dadosDaFonte>> = {
  [CNPJS_DA_FONTE.ativo]: {
    ...dadosDaFonte("EXEMPLO COMERCIO DE EMBALAGENS LTDA"),
    nome_fantasia: "EMBALAGENS EXEMPLO",
  },
  [CNPJS_DA_FONTE.baixado]: dadosDaFonte("EXEMPLO BAIXADA LTDA", "BAIXADA"),
  [CNPJS_DA_FONTE.alfanumerico]: dadosDaFonte("EXEMPLO ALFANUMERICO LTDA", "ATIVA", true),
  [CNPJS_DA_FONTE.outroAtivo]: dadosDaFonte("SEGUNDA EMPRESA EXEMPLO SA"),
};

// A API real fala com este servidor local no lugar da BrasilAPI (mesmo formato de resposta).
const subirFonteDeCnpj = () =>
  new Promise<Server>((ok) => {
    const servidor = criarServidorHttp((req, res) => {
      const cnpj = req.url?.split("/").pop() ?? "";
      const corpo = respostasDaFonte[cnpj];
      const status = cnpj === CNPJS_DA_FONTE.indisponivel ? 503 : corpo ? 200 : 404;
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(corpo ?? { message: "CNPJ não encontrado" }));
    });
    servidor.listen(PORTA_DA_FONTE_CNPJ, "127.0.0.1", () => ok(servidor));
  });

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
  for (const porta of [
    PORTA_DA_API,
    PORTA_DA_WEB,
    PORTA_DA_WEB_SEM_API,
    PORTA_DA_FONTE_CNPJ,
    PORTA_DO_STRIPE,
  ]) {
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
  const fonteDeCnpj = await subirFonteDeCnpj();
  const encerrar = async () => {
    fonteDeCnpj.close();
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
        PROXY_CONFIAVEL: "true",
        FONTE_CNPJ_URL: `http://127.0.0.1:${PORTA_DA_FONTE_CNPJ}`,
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
