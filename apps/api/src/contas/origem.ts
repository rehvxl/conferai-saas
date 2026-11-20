import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { OrigemNaoConfiavel } from "./erros.ts";

const SEGURO = new Set(["GET", "HEAD", "OPTIONS"]);

// Proteção contra CSRF para toda a API: requisição que muda estado e traz cookie só passa se o Origin
// for a web. Sem cookie não há sessão para abusar (login, cadastro e chamadas de servidor passam).
export const exigirOrigemConfiavel = (urlWeb: string) => {
  const permitida = new URL(urlWeb).origin;
  return createMiddleware<Ambiente>(async (c, next) => {
    if (!SEGURO.has(c.req.method) && c.req.header("cookie")) {
      const origem = c.req.header("origin") ?? "";
      if (origem !== permitida) throw new OrigemNaoConfiavel();
    }
    await next();
  });
};
