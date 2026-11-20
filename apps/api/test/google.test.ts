import { randomUUID } from "node:crypto";
import type { Conta, Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarHarness, type Harness, URL_WEB } from "./harness/harness.ts";
import { registrarNotasDeExemplo } from "./harness/recurso-de-exemplo.ts";

const codigo = async (resposta: Response) => ((await resposta.json()) as Problema).codigo;
const email = () => `${randomUUID()}@exemplo.teste`;

describe("Login com Google", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness({}, { google: true });
    await registrarNotasDeExemplo(h);
  });
  afterAll(() => h.encerrar());

  const eu = async (cookie: string) => {
    const resposta = await h.requisitar("/contas/eu", {}, cookie);
    return { status: resposta.status, conta: (await resposta.json()) as Conta };
  };
  const contasComEmail = async (e: string) =>
    (await h.sql<{ id: string }[]>`select id from contas.conta where email = ${e}`).map(
      (c) => c.id,
    );
  const entradasNoBanco = async (contaId: string) =>
    (
      await h.sql<
        { provider: string }[]
      >`select provider_id as provider from contas.credencial where user_id = ${contaId} order by provider_id`
    ).map((c) => c.provider);

  it("informa quais provedores estão ligados", async () => {
    const resposta = await h.requisitar("/contas/provedores");

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ google: true, simulado: false });
  });

  describe("Conta nova", () => {
    it("cria a Conta com sessão, e-mail confirmado, sem aceite dos termos, e segue para a tela A2", async () => {
      const e = email();

      const { status, destino, cookie } = await h.entrarComGoogle({
        email: e,
        emailVerificado: true,
        nome: "Beto Google",
      });

      expect(status).toBe(302);
      expect(destino).toBe(`${URL_WEB}/cadastro/termos?proximo=%2Fempresas`);
      const { status: statusEu, conta } = await eu(cookie);
      expect(statusEu).toBe(200);
      expect(conta).toMatchObject({
        nome: "Beto Google",
        email: e,
        emailConfirmado: true,
        termosAceitosEm: null,
        termosPendentes: true,
        entradas: ["google"],
      });
    });

    it("só libera os recursos depois do aceite dos termos, que fica registrado com a data", async () => {
      const { cookie } = await h.entrarComGoogle({ email: email(), emailVerificado: true });
      const criarNota = (c: string) =>
        h.requisitar("/_teste/notas", { ...h.json({ texto: "olá" }) }, c);

      const antes = await criarNota(cookie);
      expect(antes.status).toBe(403);
      expect(await codigo(antes)).toBe("termos_nao_aceitos");

      const semAceite = await h.requisitar("/contas/aceitar-termos", h.json({}), cookie);
      expect(semAceite.status).toBe(400);

      const instante = Date.now();
      const aceite = await h.requisitar(
        "/contas/aceitar-termos",
        h.json({ aceiteTermos: true }),
        cookie,
      );
      expect(aceite.status).toBe(200);
      const { termosAceitosEm, termosPendentes } = (await aceite.json()) as Conta;
      expect(termosPendentes).toBe(false);
      expect(Date.parse(termosAceitosEm as string)).toBeGreaterThanOrEqual(instante - 1000);
      expect((await criarNota(cookie)).status).toBe(201);
    });

    it("volta ao destino pedido quando a Conta já existe pelo Google", async () => {
      const perfil = { email: email(), emailVerificado: true };
      await h.entrarComGoogle(perfil);

      const { destino, cookie } = await h.entrarComGoogle(perfil, "/tabelas");

      expect(destino).toBe(`${URL_WEB}/tabelas`);
      expect((await eu(cookie)).status).toBe(200);
    });
  });

  describe("e-mail igual ao de uma Conta existente", () => {
    it("liga o Google à mesma Conta quando o e-mail está verificado, sem criar outra", async () => {
      const dona = await h.criarConta();

      const { destino, cookie } = await h.entrarComGoogle({
        email: dona.email,
        emailVerificado: true,
      });

      // Não é Conta nova: vai direto ao destino, sem a tela de termos.
      expect(destino).toBe(`${URL_WEB}/empresas`);
      const { conta } = await eu(cookie);
      expect(conta.id).toBe(dona.id);
      expect(conta.entradas).toEqual(["senha", "google"]);
      expect(conta.termosAceitosEm).not.toBeNull();
      expect(conta.termosPendentes).toBe(false);
      expect(await contasComEmail(dona.email)).toEqual([dona.id]);
      // A senha continua valendo.
      expect((await h.entrar(dona.email)).status).toBe(200);
    });

    it("compara o e-mail sem diferenciar maiúsculas", async () => {
      const dona = await h.criarConta();

      const { cookie } = await h.entrarComGoogle({
        email: dona.email.toUpperCase(),
        emailVerificado: true,
      });

      expect((await eu(cookie)).conta.id).toBe(dona.id);
    });

    it("não liga quando o Google não verificou o e-mail: recusa e volta a Entrar com o erro", async () => {
      const dona = await h.criarConta();

      const { status, destino, cookie } = await h.entrarComGoogle({
        email: dona.email,
        emailVerificado: false,
      });

      expect(status).toBe(302);
      expect(destino).toBe(`${URL_WEB}/entrar?error=account_not_linked`);
      expect(cookie).toBe("");
      expect(await entradasNoBanco(dona.id)).toEqual(["credential"]);
      expect(await contasComEmail(dona.email)).toEqual([dona.id]);
    });

    it("não liga a uma Conta cujo e-mail ainda não foi confirmado (evita assumir a Conta aberta por outra pessoa)", async () => {
      const e = email();
      await h.cadastrar({ email: e });

      const { destino, cookie } = await h.entrarComGoogle({ email: e, emailVerificado: true });

      expect(destino).toBe(`${URL_WEB}/entrar?error=account_not_linked`);
      expect(cookie).toBe("");
      const [id] = await contasComEmail(e);
      expect(await entradasNoBanco(id as string)).toEqual(["credential"]);
    });
  });

  it("não cria Conta quando o Google não verificou o e-mail", async () => {
    const e = email();

    const { destino, cookie } = await h.entrarComGoogle({ email: e, emailVerificado: false });

    expect(destino).toBe(`${URL_WEB}/entrar?error=unable_to_create_user`);
    expect(cookie).toBe("");
    expect(await contasComEmail(e)).toEqual([]);
  });

  it("volta a Entrar com o erro quando o Google nega o acesso", async () => {
    const inicio = await h.requisitar("/contas/google", h.json({}));
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";

    const resposta = await h.app.request(
      `/contas/auth/callback/google?error=access_denied&state=${encodeURIComponent(state)}`,
      { headers: { cookie: h.cookieDe(inicio) } },
    );

    expect(resposta.status).toBe(302);
    expect(resposta.headers.get("location")).toBe(`${URL_WEB}/entrar?error=access_denied`);
  });

  it("recusa state que não foi emitido por nós", async () => {
    const resposta = await h.app.request("/contas/auth/callback/google?code=x&state=forjado");

    expect(resposta.status).toBe(302);
    expect(resposta.headers.get("location")).toMatch(new RegExp(`^${URL_WEB}/entrar\\?error=`));
    expect(resposta.headers.getSetCookie().filter((c) => c.includes("session_token"))).toEqual([]);
  });

  it.each(["https://mal.exemplo/empresas", "//mal.exemplo", "empresas"])(
    "só aceita rota interna como destino (%s)",
    async (proximo) => {
      const resposta = await h.requisitar("/contas/google", h.json({ proximo }));

      expect(resposta.status).toBe(400);
    },
  );

  it("não expõe as demais rotas do Better Auth (que contornariam contratos e a resposta sem enumeração)", async () => {
    for (const caminho of [
      "/contas/auth/sign-up/email",
      "/contas/auth/sign-in/email",
      "/contas/auth/ok",
    ]) {
      expect((await h.requisitar(caminho)).status).toBe(404);
      expect((await h.requisitar(caminho, h.json({}))).status).toBe(404);
    }
  });
});

describe("sem credenciais do Google", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness();
  });
  afterAll(() => h.encerrar());

  it("o provedor fica desligado: a web esconde o botão e a API recusa o login", async () => {
    expect(await (await h.requisitar("/contas/provedores")).json()).toEqual({
      google: false,
      simulado: false,
    });

    const inicio = await h.requisitar("/contas/google", h.json({}));
    expect(inicio.status).toBe(404);
    expect(await codigo(inicio)).toBe("provedor_indisponivel");

    const callback = await h.requisitar("/contas/auth/callback/google?code=x&state=y");
    expect(callback.status).toBe(404);
  });
});
