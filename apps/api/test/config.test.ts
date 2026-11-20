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
      PORT: 3001,
      LOG_LEVEL: "info",
      TERMOS_USO_VERSAO: "1",
      POLITICA_PRIVACIDADE_VERSAO: "1",
      PROXY_CONFIAVEL: false,
    });
  });

  it.each([
    { DATABASE_URL: "" },
    { ...base, PORT: "abc" },
    { ...base, LOG_LEVEL: "falador" },
    { ...base, BETTER_AUTH_SECRET: "curto" },
    { DATABASE_URL: "postgres://x" },
    { ...base, WEB_URL: "nao-e-url" },
  ])("rejeita variável inválida %j", (env) => {
    expect(() => carregarConfig(env)).toThrow();
  });
});
