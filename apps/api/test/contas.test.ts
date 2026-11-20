import type { Problema } from "@conferai/contratos";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tokenDoEmail } from "./harness/email-fake.ts";
import { criarHarness, type Harness, SENHA_DE_TESTE, URL_WEB } from "./harness/harness.ts";

const codigo = async (resposta: Response) => ((await resposta.json()) as Problema).codigo;

describe("Conta com e-mail e senha", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await criarHarness();
  });
  afterAll(() => h.encerrar());
  const contas = async (email: string) =>
    (
      await h.sql<
        { total: number }[]
      >`select count(*)::int as total from contas.conta where email = ${email}`
    )[0]?.total;

  describe("cadastro e confirmação de e-mail", () => {
    it("cria a Conta sem sessão, envia o link de confirmação e só deixa entrar depois de confirmar", async () => {
      const email = "cadastro@exemplo.teste";

      const cadastro = await h.cadastrar({ email });
      expect(cadastro.status).toBe(202);
      const mensagem = await h.esperarEmail(email);
      expect(mensagem.texto).toContain(`${URL_WEB}/confirmar-email?token=`);
      expect(cadastro.headers.getSetCookie()).toEqual([]);

      const antes = await h.entrar(email);
      expect(antes.status).toBe(403);
      expect(await codigo(antes)).toBe("email_nao_confirmado");

      const confirmacao = await h.requisitar(
        "/contas/confirmar-email",
        h.json({ token: tokenDoEmail(mensagem) }),
      );
      expect(confirmacao.status).toBe(204);
      expect((await h.entrar(email)).status).toBe(200);
    });

    it("registra o aceite dos termos com a data e a versão vigente", async () => {
      const antes = Date.now();
      const conta = await h.criarConta();

      const eu = (await (await conta.requisitar("/contas/eu")).json()) as {
        emailConfirmado: boolean;
        termosAceitosEm: string;
        termosUsoVersaoAceita: string;
        politicaPrivacidadeVersaoAceita: string;
        termosPendentes: boolean;
      };

      expect(eu.emailConfirmado).toBe(true);
      expect(Date.parse(eu.termosAceitosEm)).toBeGreaterThanOrEqual(antes - 1000);
      expect(Date.parse(eu.termosAceitosEm)).toBeLessThanOrEqual(Date.now());
      expect(eu.termosUsoVersaoAceita).toBe("1");
      expect(eu.politicaPrivacidadeVersaoAceita).toBe("1");
      expect(eu.termosPendentes).toBe(false);
    });

    it.each([
      { nome: "sem aceite dos termos", dados: { aceiteTermos: false } },
      { nome: "com a senha curta", dados: { senha: "curta" } },
      { nome: "com e-mail inválido", dados: { email: "nao-e-email" } },
    ])("recusa o cadastro $nome com 400 e não cria a Conta", async ({ dados }) => {
      const corpo = {
        nome: "Ana",
        email: "invalido@exemplo.teste",
        senha: SENHA_DE_TESTE,
        aceiteTermos: true,
        ...dados,
      };

      const resposta = await h.requisitar("/contas/cadastro", h.json(corpo));

      expect(resposta.status).toBe(400);
      expect(await codigo(resposta)).toBe("requisicao_invalida");
      expect(await contas(corpo.email)).toBe(0);
    });

    it("responde igual para e-mail já cadastrado, sem criar outra Conta", async () => {
      const conta = await h.criarConta();

      const repetido = await h.cadastrar({ email: conta.email, senha: "outra-senha-456" });

      expect(repetido.status).toBe(202);
      expect(await contas(conta.email)).toBe(1);
      // A senha original continua valendo: o cadastro repetido não a trocou.
      expect((await h.entrar(conta.email)).status).toBe(200);
    });

    it("recusa token de confirmação inválido", async () => {
      const resposta = await h.requisitar("/contas/confirmar-email", h.json({ token: "lixo" }));

      expect(resposta.status).toBe(400);
      expect(await codigo(resposta)).toBe("token_invalido");
    });

    it("reenvia a confirmação sem revelar se a Conta existe", async () => {
      const email = "reenvio@exemplo.teste";
      await h.cadastrar({ email });
      await h.esperarEmail(email);

      const existente = await h.requisitar("/contas/reenviar-confirmacao", h.json({ email }));
      const inexistente = await h.requisitar(
        "/contas/reenviar-confirmacao",
        h.json({ email: "ninguem@exemplo.teste" }),
      );

      expect(existente.status).toBe(202);
      expect(inexistente.status).toBe(202);
      await h.esperarEmail(email, 1);
      expect(h.emailsPara("ninguem@exemplo.teste")).toHaveLength(0);
    });
  });

  describe("login e sessão", () => {
    it("inicia a sessão num cookie HttpOnly e devolve a Conta", async () => {
      const conta = await h.criarConta();

      const resposta = await h.entrar(conta.email);

      expect(resposta.status).toBe(200);
      expect(await resposta.json()).toMatchObject({ email: conta.email, emailConfirmado: true });
      const cookie = resposta.headers.getSetCookie().join("\n");
      expect(cookie).toContain("conferai.session_token=");
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
    });

    it("marca o cookie como Secure quando a API roda em HTTPS", async () => {
      const seguro = await criarHarness({}, { urlApi: "https://api.exemplo.teste" });
      const conta = await seguro.criarConta();

      const resposta = await seguro.entrar(conta.email);

      const cookie = resposta.headers.getSetCookie().join("\n");
      expect(cookie).toContain("__Secure-conferai.session_token=");
      expect(cookie).toMatch(/Secure/);
      await seguro.encerrar();
    });

    it("trata e-mail inexistente e senha errada do mesmo jeito", async () => {
      const conta = await h.criarConta();

      const senhaErrada = await h.entrar(conta.email, "senha-errada-999");
      const inexistente = await h.entrar("fantasma@exemplo.teste");

      expect(senhaErrada.status).toBe(401);
      expect(inexistente.status).toBe(401);
      expect(await codigo(senhaErrada)).toBe("credenciais_invalidas");
      expect(await codigo(inexistente)).toBe("credenciais_invalidas");
    });

    it("recusa /contas/eu sem sessão", async () => {
      const resposta = await h.requisitar("/contas/eu");

      expect(resposta.status).toBe(401);
      expect(await codigo(resposta)).toBe("nao_autenticado");
    });

    it("recusa requisição com cookie vindo de origem não confiável (CSRF)", async () => {
      const conta = await h.criarConta();

      const resposta = await h.app.request("/contas/sair", {
        method: "POST",
        headers: { cookie: conta.cookie, origin: "http://site-malicioso.teste" },
      });

      expect(resposta.status).toBe(403);
      expect(await codigo(resposta)).toBe("origem_nao_confiavel");
      expect((await conta.requisitar("/contas/eu")).status).toBe(200);
    });

    it("sair encerra só a sessão deste dispositivo", async () => {
      const conta = await h.criarConta();
      const outro = h.cookieDe(await h.entrar(conta.email));

      const resposta = await conta.requisitar("/contas/sair", { method: "POST" });

      expect(resposta.status).toBe(204);
      expect((await conta.requisitar("/contas/eu")).status).toBe(401);
      expect((await h.requisitar("/contas/eu", {}, outro)).status).toBe(200);
    });

    it("sair de todos os dispositivos encerra todas as sessões", async () => {
      const conta = await h.criarConta();
      const outro = h.cookieDe(await h.entrar(conta.email));

      const resposta = await conta.requisitar("/contas/sair-de-todos-os-dispositivos", {
        method: "POST",
      });

      expect(resposta.status).toBe(204);
      expect((await conta.requisitar("/contas/eu")).status).toBe(401);
      expect((await h.requisitar("/contas/eu", {}, outro)).status).toBe(401);
    });

    it("exige sessão para sair de todos os dispositivos", async () => {
      const resposta = await h.requisitar("/contas/sair-de-todos-os-dispositivos", {
        method: "POST",
      });

      expect(resposta.status).toBe(401);
    });
  });

  describe("redefinição de senha", () => {
    it("redefine pelo link do e-mail, troca a senha e encerra as sessões antigas", async () => {
      const conta = await h.criarConta();
      const antes = h.emailsPara(conta.email).length;

      const pedido = await h.requisitar("/contas/esqueci-a-senha", h.json({ email: conta.email }));
      expect(pedido.status).toBe(202);
      const mensagem = await h.esperarEmail(conta.email, antes);
      expect(mensagem.texto).toContain(`${URL_WEB}/redefinir-senha?token=`);

      const token = tokenDoEmail(mensagem);
      const redefinicao = await h.requisitar(
        "/contas/redefinir-senha",
        h.json({ token, novaSenha: "nova-senha-789" }),
      );

      expect(redefinicao.status).toBe(204);
      expect((await h.entrar(conta.email)).status).toBe(401);
      expect((await h.entrar(conta.email, "nova-senha-789")).status).toBe(200);
      expect((await conta.requisitar("/contas/eu")).status).toBe(401);

      const reuso = await h.requisitar(
        "/contas/redefinir-senha",
        h.json({ token, novaSenha: "outra-senha-000" }),
      );
      expect(reuso.status).toBe(400);
      expect(await codigo(reuso)).toBe("token_invalido");
    });

    it("não revela se o e-mail tem Conta e não envia e-mail a quem não tem", async () => {
      const inexistente = await h.requisitar(
        "/contas/esqueci-a-senha",
        h.json({ email: "fantasma2@exemplo.teste" }),
      );

      expect(inexistente.status).toBe(202);
      expect(h.emailsPara("fantasma2@exemplo.teste")).toHaveLength(0);
    });

    it("recusa nova senha curta e token inválido", async () => {
      const curta = await h.requisitar(
        "/contas/redefinir-senha",
        h.json({ token: "x", novaSenha: "curta" }),
      );
      const invalido = await h.requisitar(
        "/contas/redefinir-senha",
        h.json({ token: "lixo", novaSenha: "nova-senha-789" }),
      );

      expect(curta.status).toBe(400);
      expect(invalido.status).toBe(400);
      expect(await codigo(invalido)).toBe("token_invalido");
    });
  });

  describe("limite de tentativas", () => {
    const LIMITE_ESTREITO = { entrar: { maximo: 3, janelaSegundos: 3600 } };
    const LIMITE_REDEFINIR = { redefinir_senha: { maximo: 3, janelaSegundos: 3600 } };
    const LIMITE_ESQUECI = { esqueci_a_senha: { maximo: 3, janelaSegundos: 3600 } };

    it("bloqueia força bruta no login com 429 e Retry-After", async () => {
      const limite = await criarHarness({}, { limitesTentativas: LIMITE_ESTREITO });
      const conta = await limite.criarConta();

      for (let i = 0; i < 3; i++) {
        expect((await limite.entrar(conta.email, "senha-errada")).status).toBe(401);
      }
      const bloqueado = await limite.entrar(conta.email, "senha-errada");
      expect(bloqueado.status).toBe(429);
      expect(await codigo(bloqueado)).toBe("limite_de_tentativas");
      expect(bloqueado.headers.get("Retry-After")).toMatch(/^\d+$/);
      await limite.encerrar();
    });

    it("bloqueia força bruta na redefinição de senha com 429 e Retry-After", async () => {
      const limite = await criarHarness({}, { limitesTentativas: LIMITE_REDEFINIR });

      for (let i = 0; i < 3; i++) {
        expect(
          (
            await limite.requisitar(
              "/contas/redefinir-senha",
              limite.json({ token: "lixo", novaSenha: "nova-senha-789" }),
            )
          ).status,
        ).toBe(400);
      }
      const bloqueado = await limite.requisitar(
        "/contas/redefinir-senha",
        limite.json({ token: "lixo", novaSenha: "nova-senha-789" }),
      );
      expect(bloqueado.status).toBe(429);
      expect(bloqueado.headers.get("Retry-After")).toMatch(/^\d+$/);
      await limite.encerrar();
    });

    it("não revela existência de e-mail ao atingir o limite em esqueci a senha", async () => {
      const limite = await criarHarness({}, { limitesTentativas: LIMITE_ESQUECI });
      const conta = await limite.criarConta();
      const pedido = (email: string) =>
        limite.requisitar("/contas/esqueci-a-senha", limite.json({ email }));

      for (let i = 0; i < 3; i++) expect((await pedido(conta.email)).status).toBe(202);
      const existente = await pedido(conta.email);
      const inexistente = await pedido("fantasma-limite@exemplo.teste");

      expect(existente.status).toBe(429);
      expect(inexistente.status).toBe(429);
      expect(await codigo(existente)).toBe("limite_de_tentativas");
      expect(await codigo(inexistente)).toBe("limite_de_tentativas");
      await limite.encerrar();
    });
  });

  describe("versão dos termos aceitos", () => {
    it("exige novo aceite quando a versão vigente muda", async () => {
      const conta = await h.criarConta();
      await h.sql`update contas.conta set termos_uso_versao_aceita = '0' where id = ${conta.id}`;

      const pendente = (await (await conta.requisitar("/contas/eu")).json()) as {
        termosPendentes: boolean;
      };
      expect(pendente.termosPendentes).toBe(true);

      const aceite = await conta.requisitar(
        "/contas/aceitar-termos",
        h.json({ aceiteTermos: true }),
      );
      expect(aceite.status).toBe(200);
      const corpo = (await aceite.json()) as {
        termosPendentes: boolean;
        termosUsoVersaoAceita: string;
      };
      expect(corpo.termosPendentes).toBe(false);
      expect(corpo.termosUsoVersaoAceita).toBe("1");
    });
  });

  describe("observabilidade e contrato", () => {
    it("não registra e-mail, nome, senha nem token nos logs", async () => {
      const conta = await h.criarConta("sigiloso@exemplo.teste");
      await h.requisitar("/contas/esqueci-a-senha", h.json({ email: conta.email }));
      await h.entrar(conta.email, "senha-errada-999");
      const texto = JSON.stringify(h.logs());

      for (const segredo of ["sigiloso@exemplo.teste", "Ana Contadora", SENHA_DE_TESTE, "token="]) {
        expect(texto).not.toContain(segredo);
      }
    });

    it("declara todas as rotas de Conta no OpenAPI, com o esquema de sessão por cookie", async () => {
      const doc = (await (await h.app.request("/openapi.json")).json()) as {
        paths: Record<string, unknown>;
        components: { securitySchemes: Record<string, { in: string }> };
      };

      expect(Object.keys(doc.paths)).toEqual(
        expect.arrayContaining([
          "/contas/cadastro",
          "/contas/confirmar-email",
          "/contas/reenviar-confirmacao",
          "/contas/entrar",
          "/contas/sair",
          "/contas/sair-de-todos-os-dispositivos",
          "/contas/esqueci-a-senha",
          "/contas/redefinir-senha",
          "/contas/aceitar-termos",
          "/contas/eu",
        ]),
      );
      expect(doc.components.securitySchemes.sessao?.in).toBe("cookie");
    });
  });
});
