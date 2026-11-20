import { OpenAPIHono } from "@hono/zod-openapi";
import { requestId } from "hono/request-id";
import type postgres from "postgres";
import type { Ambiente } from "./ambiente.ts";
import { converterErro, RequisicaoInvalida, RotaNaoEncontrada } from "./erros.ts";
import type { Logger } from "./logs.ts";
import type { Portas } from "./portas.ts";
import { registrarSaude } from "./saude.ts";
import { registrarRotasTabelas } from "./tabelas/rotas.ts";

export type Dependencias = { sql: postgres.Sql; log: Logger; portas: Portas };

export const criarApp = ({ sql, log }: Dependencias) => {
  const app = new OpenAPIHono<Ambiente>({
    defaultHook: (resultado) => {
      if (!resultado.success) {
        throw new RequisicaoInvalida(
          resultado.error.issues.map((i) => ({
            caminho: i.path.join("."),
            mensagem: i.message,
          })),
        );
      }
    },
  });

  app.use(requestId());
  app.use(async (c, next) => {
    const inicio = performance.now();
    c.set("log", log.child({ idRequisicao: c.get("requestId") }));
    await next();
    // Rota (padrão), não o caminho: a URL pode carregar dado pessoal.
    c.get("log").info(
      {
        metodo: c.req.method,
        rota: c.req.routePath,
        status: c.res.status,
        duracaoMs: Math.round(performance.now() - inicio),
      },
      "requisição",
    );
  });
  app.onError(converterErro);
  // Retorna em vez de lançar: um throw aqui escaparia do middleware de log.
  app.notFound((c) => converterErro(new RotaNaoEncontrada(), c));

  registrarSaude(app, sql);
  registrarRotasTabelas(app, sql);
  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: { title: "Conferai API", version: "0.0.0" },
  });

  return app;
};
