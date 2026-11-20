import { randomUUID } from "node:crypto";
import { Writable } from "node:stream";
import postgres from "postgres";
import { inject, vi } from "vitest";
import { criarApp } from "../../src/app.ts";
import { aplicarMigracoes } from "../../src/banco/migrar.ts";
import { criarGoogleSimulado } from "../../src/contas/index.ts";
import { LIMITES_PADRAO } from "../../src/contas/limite-tentativas.ts";
import { criarLogger } from "../../src/logs.ts";
import type { Portas } from "../../src/portas.ts";
import { criarCnpjFake } from "./cnpj-fake.ts";
import { criarEmailFake, tokenDoEmail } from "./email-fake.ts";
import { criarGoogleFake, type PerfilGoogle } from "./google-fake.ts";
import { assinarCorpo, criarStripeFake, PRECO_PRO, SEGREDO_DO_WEBHOOK } from "./stripe-fake.ts";

export const URL_WEB = "http://web.teste";
export const SENHA_DE_TESTE = "senha-forte-123";
// Quem se cadastra com este e-mail é administrador nos testes (ADMIN_EMAILS).
export const EMAIL_DO_DONO = "dono@exemplo.teste";

const json = (corpo: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(corpo),
});

// Cookie de sessão a partir dos Set-Cookie de uma resposta.
const cookieDe = (resposta: Response) =>
  resposta.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .filter((c) => c && !c.endsWith("="))
    .join("; ");

// Monta o app real sobre um Postgres de verdade (banco exclusivo do arquivo de teste, com as migrations
// aplicadas) e fakes das portas externas. Chame no `beforeAll` e feche no `afterAll`.
const CONFIG_CONTAS_PADRAO = {
  segredo: "s".repeat(32),
  termosUsoVersao: "1",
  politicaPrivacidadeVersao: "1",
  proxyConfiavel: false,
  administradores: [EMAIL_DO_DONO],
};

// A suíte de Conta cria muitas Contas no mesmo IP; não exercitamos o limite a menos que o teste peça.
const LIMITES_TESTE = Object.fromEntries(
  Object.entries(LIMITES_PADRAO).map(([acao, limite]) => [acao, { ...limite, maximo: 10_000 }]),
) as typeof LIMITES_PADRAO;

export const criarHarness = async (
  fakes: Partial<Portas> = {},
  {
    urlApi = "http://api.teste",
    agora,
    contarEmpresas,
    semStripe = false,
    contas: contasExtra = {},
    limitesTentativas = LIMITES_TESTE,
    google = false,
    simulado = false,
  }: {
    google?: boolean;
    // Modo `PROVEDORES_SIMULADOS`: Google e Stripe simulados no lugar dos fakes de porta.
    simulado?: boolean;
    urlApi?: string;
    agora?: () => Date;
    contarEmpresas?: (contaId: string) => Promise<number>;
    // Stripe não configurado: a Assinatura fica indisponível.
    semStripe?: boolean;
    contas?: Partial<typeof CONFIG_CONTAS_PADRAO> & {
      termosUsoVersao?: string;
      politicaPrivacidadeVersao?: string;
    };
    limitesTentativas?: Parameters<typeof criarApp>[0]["limitesTentativas"];
  } = {},
) => {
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

  const googleSimulado = simulado ? criarGoogleSimulado() : undefined;
  const desfazerFetchSimulado = googleSimulado?.instalar();
  const email = criarEmailFake();
  const cnpj = criarCnpjFake();
  const stripe = criarStripeFake();
  const app = criarApp({
    sql,
    log,
    portas: {
      email: email.porta,
      cnpj: cnpj.porta,
      ...(!semStripe && { stripe: stripe.porta }),
      ...fakes,
    },
    assinaturas: semStripe
      ? undefined
      : { precoPro: PRECO_PRO, segredoDoWebhook: SEGREDO_DO_WEBHOOK },
    contas: { ...CONFIG_CONTAS_PADRAO, ...contasExtra, urlApi, urlWeb: URL_WEB },
    limitesTentativas,
    agora,
    contarEmpresas,
    provedoresSimulados: googleSimulado && { google: googleSimulado },
    provedoresSociais: google
      ? { google: { clientId: "id-de-teste", clientSecret: "segredo-de-teste" } }
      : undefined,
  });
  const googleFake = google ? criarGoogleFake() : undefined;

  // Requisição como a web faria: JSON, com a origem confiável e, se houver, o cookie da sessão.
  const requisitar = (caminho: string, init: RequestInit = {}, cookie?: string) => {
    const headers = new Headers(init.headers);
    headers.set("origin", URL_WEB);
    if (cookie) headers.set("cookie", cookie);
    return app.request(caminho, { ...init, headers });
  };

  // Entrega ao webhook um evento assinado, como o Stripe faria. `segredo` e `instante` permitem forjar.
  const enviarWebhook = (
    evento: unknown,
    {
      segredo,
      instante,
      cabecalho,
    }: { segredo?: string; instante?: number; cabecalho?: string | null } = {},
  ) => {
    const corpo = typeof evento === "string" ? evento : JSON.stringify(evento);
    const assinatura =
      cabecalho === undefined
        ? assinarCorpo(
            corpo,
            segredo,
            instante ?? Math.floor((agora?.() ?? new Date()).getTime() / 1000),
          )
        : cabecalho;
    return app.request("/webhooks/stripe", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(assinatura && { "stripe-signature": assinatura }),
      },
      body: corpo,
    });
  };

  const emailsPara = (para: string) => email.enviados.filter((e) => e.para === para);
  // O e-mail sai em segundo plano (não atrasa a resposta), então o teste espera por ele.
  const esperarEmail = (para: string, depoisDe = 0) =>
    vi.waitFor(() => {
      const achados = emailsPara(para);
      if (achados.length <= depoisDe) throw new Error(`sem e-mail novo para ${para}`);
      return achados[achados.length - 1] as (typeof achados)[number];
    });

  const cadastrar = (dados: { nome?: string; email: string; senha?: string }) =>
    requisitar(
      "/contas/cadastro",
      json({
        nome: dados.nome ?? "Ana Contadora",
        email: dados.email,
        senha: dados.senha ?? SENHA_DE_TESTE,
        aceiteTermos: true,
      }),
    );

  const entrar = (emailDaConta: string, senha = SENHA_DE_TESTE) =>
    requisitar("/contas/entrar", json({ email: emailDaConta, senha }));

  // Cadastra, confirma o e-mail pelo link recebido e devolve a Conta já com sessão.
  const criarConta = async (emailDaConta = `${randomUUID()}@exemplo.teste`) => {
    await cadastrar({ email: emailDaConta });
    const token = tokenDoEmail(await esperarEmail(emailDaConta));
    const resposta = await requisitar("/contas/confirmar-email", json({ token }));
    const cookie = cookieDe(resposta);
    const { id } = (await (await requisitar("/contas/eu", {}, cookie)).json()) as { id: string };
    return {
      id,
      email: emailDaConta,
      senha: SENHA_DE_TESTE,
      cookie,
      requisitar: (caminho: string, init?: RequestInit) => requisitar(caminho, init, cookie),
    };
  };

  // Percorre o login com Google como o navegador faria, com o Google simulado: inicia, "volta" do Google
  // com o código do perfil e devolve o redirecionamento do callback (e o cookie da sessão, se houve).
  const entrarComGoogle = async (perfil: PerfilGoogle, proximo?: string) => {
    if (!googleFake) throw new Error("harness sem Google: use criarHarness({}, { google: true })");
    const inicio = await requisitar("/contas/google", json({ proximo }));
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    const code = googleFake.autorizar(perfil);
    const callback = await app.request(
      `/contas/auth/callback/google?code=${code}&state=${encodeURIComponent(state)}`,
      { headers: { cookie: cookieDe(inicio) } },
    );
    return {
      status: callback.status,
      destino: callback.headers.get("location") ?? "",
      cookie: cookieDe(callback),
    };
  };

  return {
    app,
    sql,
    entrarComGoogle,
    requisitar,
    cnpj,
    stripe,
    enviarWebhook,
    cadastrar,
    entrar,
    criarConta,
    emailsPara,
    esperarEmail,
    cookieDe,
    json,
    logs: () => linhasDeLog.flatMap((l) => l.split("\n").filter(Boolean)).map((l) => JSON.parse(l)),
    encerrar: async () => {
      googleFake?.restaurar();
      desfazerFetchSimulado?.();
      await sql.end();
    },
  };
};

export type Harness = Awaited<ReturnType<typeof criarHarness>>;
export type ContaDeTeste = Awaited<ReturnType<Harness["criarConta"]>>;
