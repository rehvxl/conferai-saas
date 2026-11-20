import { describe, expect, it } from "vitest";
import { carregarConfig } from "../src/config.ts";

describe("carregarConfig", () => {
  it("aplica os padrões quando só o obrigatório está presente", () => {
    expect(carregarConfig({ DATABASE_URL: "postgres://x" })).toEqual({
      DATABASE_URL: "postgres://x",
      PORT: 3001,
      LOG_LEVEL: "info",
    });
  });

  it.each([
    { DATABASE_URL: "" },
    { DATABASE_URL: "postgres://x", PORT: "abc" },
    { DATABASE_URL: "postgres://x", LOG_LEVEL: "falador" },
  ])("rejeita variável inválida %j", (env) => {
    expect(() => carregarConfig(env)).toThrow();
  });
});
