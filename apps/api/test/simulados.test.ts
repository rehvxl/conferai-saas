import { randomUUID } from "node:crypto";
import type { Conta, PlanoDaConta, Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ContaDeTeste, criarHarness, type Harness, URL_WEB } from "./harness/harness.ts";

const email = () => `${randomUUID()}@exemplo.teste`;
const idDaSessao = (url: string) => new URL(url).pathname.split("/").pop() ?? "";

describe("Provedores simulados", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness({}, { simulado: true, urlApi: URL_WEB });
  });
  afterAll(() => h.encerrar());

  const post = (caminho: string, corpo?: unknown, cookie?: string) =>
    h.requisitar(
      caminho,
      { ...(corpo === undefined ? { method: "POST" } : h.json(corpo)) },
      cookie,
    );

  it("informa que os provedores são simulados e que o Google está ligado", async () => {
    expect(await (await h.requisitar("/contas/provedores")).json()).toEqual({
      google: true,
      simulado: true,
    });
  });

  describe("Google simulado", () => {
    // O navegador: abre o login, escolhe o perfil na tela de consentimento simulada e volta ao callback.
    const entrarComGoogle = async (perfil: {
      email: string;
      emailVerificado: boolean;
      nome?: string;
    }) => {
      const inicio = await post("/contas/google", {});
      const { url } = (await inicio.json()) as { url: string };
      const consentimento = new URL(url);
      expect(`${consentimento.origin}${consentimento.pathname}`).toBe(`${URL_WEB}/simulado/google`);
      const autorizacao = await post("/simulado/google/autorizar", {
        ...perfil,
        state: consentimento.searchParams.get("state"),
      });
      expect(autorizacao.status).toBe(200);
      const retorno = new URL(((await autorizacao.json()) as { url: string }).url);
      expect(retorno.pathname).toBe("/contas/auth/callback/google");
      const callback = await h.app.request(`${retorno.pathname}${retorno.search}`, {
        headers: { cookie: h.cookieDe(inicio) },
      });
      return {
        destino: new URL(callback.headers.get("location") ?? "", URL_WEB),
        cookie: h.cookieDe(callback),
      };
    };
    const eu = async (cookie: string) =>
      (await (await h.requisitar("/contas/eu", {}, cookie)).json()) as Conta;

    it("cria a Conta nova com e-mail verificado e segue para o aceite dos termos", async () => {
      const e = email();

      const { destino, cookie } = await entrarComGoogle({
        email: e,
        emailVerificado: true,
        nome: "Beto",
      });

      expect(destino.pathname).toBe("/cadastro/termos");
      expect(await eu(cookie)).toMatchObject({
        email: e,
        nome: "Beto",
        termosPendentes: true,
        entradas: ["google"],
      });
    });

    it("liga o Google à Conta existente com o mesmo e-mail verificado", async () => {
      const existente = await h.criarConta();

      const { destino, cookie } = await entrarComGoogle({
        email: existente.email,
        emailVerificado: true,
      });

      expect(destino.pathname).toBe("/empresas");
      expect(await eu(cookie)).toMatchObject({ id: existente.id, entradas: ["senha", "google"] });
    });

    it("não cria nem liga Conta com e-mail que o Google não verificou", async () => {
      const e = email();

      const { destino, cookie } = await entrarComGoogle({ email: e, emailVerificado: false });

      expect(destino.pathname).toBe("/entrar");
      expect(cookie).toBe("");
      expect(await h.sql`select id from contas.conta where email = ${e}`).toHaveLength(0);
    });

    it("não aceita um código de autorização duas vezes", async () => {
      const inicio = await post("/contas/google", {});
      const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get(
        "state",
      );
      const { url } = (await (
        await post("/simulado/google/autorizar", { email: email(), emailVerificado: true, state })
      ).json()) as { url: string };
      const { pathname, search } = new URL(url);
      const chamar = () =>
        h.app.request(`${pathname}${search}`, { headers: { cookie: h.cookieDe(inicio) } });

      expect((await chamar()).headers.get("location")).toContain("/cadastro/termos");
      expect((await chamar()).headers.get("location")).toContain("error=");
    });
  });

  describe("Stripe simulado", () => {
    const plano = async (c: ContaDeTeste) =>
      (await (await c.requisitar("/contas/eu/plano")).json()) as PlanoDaConta;
    const assinar = async (c: ContaDeTeste) => {
      const checkout = await c.requisitar("/contas/eu/assinatura/checkout", { method: "POST" });
      expect(checkout.status).toBe(200);
      const id = idDaSessao(((await checkout.json()) as { url: string }).url);
      return {
        id,
        aprovar: () => c.requisitar(`/simulado/stripe/sessoes/${id}/aprovar`, { method: "POST" }),
      };
    };
    const painel = (c: ContaDeTeste, acao: string) =>
      c.requisitar(`/simulado/stripe/assinatura/${acao}`, { method: "POST" });
    const portal = async (c: ContaDeTeste) =>
      idDaSessao(
        (
          (await (
            await c.requisitar("/contas/eu/assinatura/portal", { method: "POST" })
          ).json()) as { url: string }
        ).url,
      );
    const agirNoPortal = (c: ContaDeTeste, id: string, acao: string) =>
      c.requisitar(`/simulado/stripe/sessoes/${id}/${acao}`, { method: "POST" });

    it("o checkout leva à página simulada, e aprovar assina o Pro pelo webhook assinado", async () => {
      const c = await h.criarConta();
      const { id, aprovar } = await assinar(c);

      const sessao = await c.requisitar(`/simulado/stripe/sessoes/${id}`);
      expect(await sessao.json()).toMatchObject({
        tipo: "checkout",
        email: c.email,
        assinatura: null,
      });
      expect((await plano(c)).plano).toBe("gratuito");

      const aprovada = await aprovar();
      expect(aprovada.status).toBe(200);
      expect(await aprovada.json()).toEqual({ url: `${URL_WEB}/conta/plano?checkout=sucesso` });
      expect(await plano(c)).toMatchObject({
        plano: "pro",
        origem: "assinatura",
        assinatura: { estado: "ativa" },
      });
      // Uma aprovação só: a página aprovada não cria outra Assinatura.
      expect((await aprovar()).status).toBe(404);
    });

    it("cancelar o checkout não muda nada, e quem já assina não abre outro", async () => {
      const c = await h.criarConta();
      const { id } = await assinar(c);

      expect((await c.requisitar(`/simulado/stripe/sessoes/${id}`)).status).toBe(200);
      expect((await plano(c)).plano).toBe("gratuito");

      await (await assinar(c)).aprovar();
      expect(
        (await c.requisitar("/contas/eu/assinatura/checkout", { method: "POST" })).status,
      ).toBe(409);
    });

    it("o portal cancela a Assinatura no fim do período e troca o cartão", async () => {
      const c = await h.criarConta();
      await (await assinar(c)).aprovar();
      const id = await portal(c);

      expect(await (await c.requisitar(`/simulado/stripe/sessoes/${id}`)).json()).toMatchObject({
        tipo: "portal",
        urlVoltar: `${URL_WEB}/conta/plano`,
        assinatura: { estado: "ativa" },
      });
      expect(await (await agirNoPortal(c, id, "trocar-cartao")).json()).toEqual({
        url: `${URL_WEB}/conta/plano`,
      });
      expect((await plano(c)).assinatura.estado).toBe("ativa");

      await agirNoPortal(c, id, "cancelar-assinatura");

      expect(await plano(c)).toMatchObject({ plano: "pro", assinatura: { estado: "cancelada" } });
      // O checkout não aprova pelo portal, nem o portal pelo checkout.
      expect((await agirNoPortal(c, id, "aprovar")).status).toBe(404);
    });

    it("falha de pagamento avisa por e-mail e abre o prazo; trocar o cartão o encerra", async () => {
      const c = await h.criarConta();
      await (await assinar(c)).aprovar();

      expect((await painel(c, "falha-de-pagamento")).status).toBe(204);

      expect(await plano(c)).toMatchObject({
        plano: "pro",
        assinatura: { estado: "pagamento_pendente" },
      });
      expect((await h.esperarEmail(c.email, 1)).assunto).toBe(
        "O pagamento do seu Plano Pro falhou",
      );
      await agirNoPortal(c, await portal(c), "trocar-cartao");
      expect((await plano(c)).assinatura.estado).toBe("ativa");
    });

    it("o fim do prazo de tolerância devolve a Conta ao Gratuito", async () => {
      const c = await h.criarConta();
      await (await assinar(c)).aprovar();
      await painel(c, "falha-de-pagamento");

      expect((await painel(c, "fim-da-tolerancia")).status).toBe(204);

      expect(await plano(c)).toMatchObject({
        plano: "gratuito",
        assinatura: { estado: "nenhuma" },
      });
      // Sem Assinatura vigente não há o que falhar nem encerrar.
      expect(((await (await painel(c, "falha-de-pagamento")).json()) as Problema).codigo).toBe(
        "conta_sem_assinatura",
      );
    });

    it("o painel só age na Assinatura da Conta da sessão", async () => {
      expect((await post("/simulado/stripe/assinatura/falha-de-pagamento")).status).toBe(401);
      const semAssinatura = await h.criarConta();
      expect(
        ((await (await painel(semAssinatura, "fim-da-tolerancia")).json()) as Problema).codigo,
      ).toBe("conta_sem_assinatura");
    });

    it("sessão desconhecida é 404", async () => {
      expect((await h.requisitar(`/simulado/stripe/sessoes/${randomUUID()}`)).status).toBe(404);
    });
  });

  it("sem o modo simulado as rotas não existem", async () => {
    const real = await criarHarness();
    try {
      const rotas: [string, string][] = [
        ["/simulado/google/autorizar", "POST"],
        [`/simulado/stripe/sessoes/${randomUUID()}`, "GET"],
        ["/simulado/stripe/assinatura/falha-de-pagamento", "POST"],
      ];
      for (const [caminho, metodo] of rotas)
        expect((await real.requisitar(caminho, { method: metodo })).status).toBe(404);
      expect(await (await real.requisitar("/contas/provedores")).json()).toEqual({
        google: false,
        simulado: false,
      });
    } finally {
      await real.encerrar();
    }
  });
});
