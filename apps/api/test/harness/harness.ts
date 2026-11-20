import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { Writable } from "node:stream";
import postgres from "postgres";
import { inject, vi } from "vitest";
import { criarApp } from "../../src/app.ts";
import { aplicarMigracoes } from "../../src/banco/migrar.ts";
import { criarLogger } from "../../src/logs.ts";
import type { Dependencias, Modulo } from "../../src/modulo.ts";
import { modulos } from "../../src/modulos.ts";
import type { Portas } from "../../src/portas.ts";
import { EMAIL_DO_DONO, SENHA_DE_TESTE, URL_WEB } from "./constantes.ts";
import { tokenDoEmail } from "./email-fake.ts";
import type { CriarFake, FakeDeModulo, FakesDosModulos, OpcoesDoHarness } from "./fake.ts";
import type { PerfilGoogle } from "./google-fake.ts";
import { assinarCorpo } from "./stripe-fake.ts";

export { EMAIL_DO_DONO, SENHA_DE_TESTE, URL_WEB };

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

// O fake de um módulo mora em `modulos/<nome>.ts` (ver `fake.ts`); módulo sem arquivo não tem fake.
const fakeDo = async (
  modulo: Modulo,
  opcoes: OpcoesDoHarness,
): Promise<FakeDeModulo | undefined> => {
  if (!existsSync(new URL(`./modulos/${modulo.nome}.ts`, import.meta.url))) return undefined;
  const { default: criar } = (await import(`./modulos/${modulo.nome}.ts`)) as {
    default: CriarFake;
  };
  return criar(opcoes);
};

// Monta o app real sobre um Postgres de verdade (banco exclusivo do arquivo de teste, com as migrations
// aplicadas) e fakes das portas externas, um por módulo da lista. Chame no `beforeAll` e feche no `afterAll`.
export const criarHarness = async (
  portasExtras: Partial<Portas> = {},
  opcoes: OpcoesDoHarness = {},
  // Só o teste do próprio registro muda a lista de módulos.
  lista: readonly Modulo[] = modulos,
) => {
  const { agora } = opcoes;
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

  // Cada módulo da lista traz o seu fake (portas, configuração de teste) e o que o teste enxerga dele.
  const fakesDeModulo = (
    await Promise.all(lista.map(async (m) => [m.nome, await fakeDo(m, opcoes)] as const))
  ).flatMap(([nome, fake]) => (fake ? [{ nome, ...fake }] : []));
  const fakes = Object.fromEntries(
    fakesDeModulo.map((f) => [f.nome, f.expor]),
  ) as unknown as FakesDosModulos;
  const app = criarApp(
    {
      sql,
      log,
      agora,
      portas: Object.assign({}, ...fakesDeModulo.map((f) => f.portas), portasExtras),
      ...Object.assign({}, ...fakesDeModulo.map((f) => f.dependencias)),
    } as Dependencias,
    lista,
  );
  const { email, empresasAtendidas: cnpj, assinaturas: stripe, contas } = fakes;
  const googleFake = contas?.google;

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
    // Os fakes dos módulos (`modulos/<nome>.ts`); `cnpj` e `stripe` são atalhos dos de Empresas atendidas e Assinaturas.
    fakes,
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
      for (const f of fakesDeModulo) f.encerrar?.();
      await sql.end();
    },
  };
};

export type Harness = Awaited<ReturnType<typeof criarHarness>>;
export type ContaDeTeste = Awaited<ReturnType<Harness["criarConta"]>>;
