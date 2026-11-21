import { describe, expect, it } from "vitest";
import { carregarConfig } from "../src/config.ts";

const SEGREDO = "x".repeat(32);
const base = { DATABASE_URL: "postgres://x", BETTER_AUTH_SECRET: SEGREDO };

describe("carregarConfig", () => {
  it("aplica os padrões quando só o obrigatório está presente", () => {
    expect(carregarConfig({ DATABASE_URL: "postgres://x", BETTER_AUTH_SECRET: SEGREDO })).toEqual({
      DATABASE_URL: "postgres://x",
      BETTER_AUTH_SECRET: SEGREDO,
      API_URL: "http://localhost:3001",
      WEB_URL: "http://localhost:3000",
      SMTP_URL: "smtp://localhost:1025",
      EMAIL_REMETENTE: "Conferai <nao-responder@conferai.com.br>",
      ADMIN_EMAILS: [],
      ANTHROPIC_API_KEY: undefined,
      FONTE_CNPJ_URL: "https://brasilapi.com.br",
      PORT: 3001,
      LOG_LEVEL: "info",
      NODE_ENV: undefined,
      TERMOS_USO_VERSAO: "1",
      POLITICA_PRIVACIDADE_VERSAO: "1",
      PROXY_CONFIAVEL: false,
      PROVEDORES_SIMULADOS: true,
      SUGESTAO_IA_LIMIAR_CONFIANCA: 0.7,
      usarModeloSimulado: true,
    });
  });

  describe("provedores simulados", () => {
    const simulados = (env: Record<string, string>) =>
      carregarConfig({ ...base, ...env }).PROVEDORES_SIMULADOS;

    it("ligam por padrão em desenvolvimento e desligam em produção", () => {
      expect(simulados({})).toBe(true);
      expect(simulados({ NODE_ENV: "development" })).toBe(true);
      expect(simulados({ NODE_ENV: "production", ANTHROPIC_API_KEY: "sk-ant-test" })).toBe(false);
    });

    it("não ligam sozinhos quando há credenciais reais, mas ligam se pedido", () => {
      const google = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "segredo" };
      expect(simulados(google)).toBe(false);
      expect(
        simulados({
          STRIPE_SECRET_KEY: "sk_test_abc",
          STRIPE_WEBHOOK_SECRET: "whsec_abc",
          STRIPE_PRECO_PRO: "price_abc",
        }),
      ).toBe(false);
      expect(simulados({ ...google, PROVEDORES_SIMULADOS: "true" })).toBe(true);
    });

    it("desligam com false e vazio vale como ausente", () => {
      expect(simulados({ PROVEDORES_SIMULADOS: "false" })).toBe(false);
      expect(simulados({ PROVEDORES_SIMULADOS: "" })).toBe(true);
    });

    it("a API recusa subir com o modo ligado em produção", () => {
      expect(() =>
        carregarConfig({ ...base, NODE_ENV: "production", PROVEDORES_SIMULADOS: "true" }),
      ).toThrow(/PROVEDORES_SIMULADOS/);
      expect(
        simulados({
          NODE_ENV: "production",
          PROVEDORES_SIMULADOS: "false",
          ANTHROPIC_API_KEY: "sk-ant-test",
        }),
      ).toBe(false);
    });

    it("rejeita valor que não é true nem false", () => {
      expect(() => carregarConfig({ ...base, PROVEDORES_SIMULADOS: "1" })).toThrow();
    });
  });

  it("lê a lista de administradores, sem espaços nem maiúsculas", () => {
    expect(
      carregarConfig({ ...base, ADMIN_EMAILS: " Dono@Exemplo.com ,outro@exemplo.com," })
        .ADMIN_EMAILS,
    ).toEqual(["dono@exemplo.com", "outro@exemplo.com"]);
  });

  describe("Stripe", () => {
    const stripe = {
      STRIPE_SECRET_KEY: "sk_test_abc",
      STRIPE_WEBHOOK_SECRET: "whsec_abc",
      STRIPE_PRECO_PRO: "price_abc",
    };

    it("sobe sem as variáveis do Stripe, e vazias valem como ausentes", () => {
      expect(carregarConfig(base).STRIPE_SECRET_KEY).toBeUndefined();
      expect(
        carregarConfig({ ...base, STRIPE_SECRET_KEY: "", STRIPE_PRECO_PRO: "" }).STRIPE_PRECO_PRO,
      ).toBeUndefined();
    });

    it("aceita as três juntas", () => {
      expect(carregarConfig({ ...base, ...stripe }).STRIPE_PRECO_PRO).toBe("price_abc");
    });

    it.each([
      ["só a chave", { STRIPE_SECRET_KEY: stripe.STRIPE_SECRET_KEY }],
      ["sem o preço", { ...stripe, STRIPE_PRECO_PRO: undefined }],
      ["chave de produção", { ...stripe, STRIPE_SECRET_KEY: "sk_live_abc" }],
      ["segredo que não é de webhook", { ...stripe, STRIPE_WEBHOOK_SECRET: "abc" }],
    ])("rejeita %s", (_nome, extra) => {
      expect(() => carregarConfig({ ...base, ...extra })).toThrow();
    });
  });

  it.each([
    { DATABASE_URL: "" },
    { ...base, PORT: "abc" },
    { ...base, LOG_LEVEL: "falador" },
    { ...base, BETTER_AUTH_SECRET: "curto" },
    { DATABASE_URL: "postgres://x" },
    { ...base, WEB_URL: "nao-e-url" },
    { ...base, ADMIN_EMAILS: "dono@exemplo.com,nao-e-email" },
  ])("rejeita variável inválida %j", (env) => {
    expect(() => carregarConfig(env)).toThrow();
  });

  describe("login com Google", () => {
    it("liga com as duas credenciais e trata variável em branco como ausente", () => {
      const ligado = carregarConfig({
        ...base,
        GOOGLE_CLIENT_ID: "id",
        GOOGLE_CLIENT_SECRET: "segredo",
      });
      expect([ligado.GOOGLE_CLIENT_ID, ligado.GOOGLE_CLIENT_SECRET]).toEqual(["id", "segredo"]);

      const desligado = carregarConfig({ ...base, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" });
      expect([desligado.GOOGLE_CLIENT_ID, desligado.GOOGLE_CLIENT_SECRET]).toEqual([
        undefined,
        undefined,
      ]);
    });

    it.each([{ GOOGLE_CLIENT_ID: "id" }, { GOOGLE_CLIENT_SECRET: "segredo" }])(
      "não sobe com só uma das duas credenciais %j",
      (google) => {
        expect(() => carregarConfig({ ...base, ...google })).toThrow(/andam juntos/);
      },
    );
  });
});
