import { OpenAPIHono } from "@hono/zod-openapi";
import { requestId } from "hono/request-id";
import type { Ambiente } from "./ambiente.ts";
import { converterErro, RequisicaoInvalida, RotaNaoEncontrada } from "./erros.ts";
import { type Dependencias, type Modulo, montarContexto } from "./modulo.ts";
import { modulos } from "./modulos.ts";
import { registrarSaude } from "./saude.ts";

export type { LimitesTentativasContas } from "./contas/modulo.ts";
export type { Dependencias } from "./modulo.ts";

// Compõe a API: o núcleo (requisição, log, erros, saúde) e, para cada módulo da lista, middlewares, serviços
// e rotas. `lista` só muda em teste, para provar que módulo novo entra sem mexer aqui.
export const criarApp = (dependencias: Dependencias, lista: readonly Modulo[] = modulos) => {
  const { sql, log } = dependencias;
  const contexto = montarContexto(dependencias, lista);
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
  for (const modulo of lista) modulo.middleware?.(app, contexto);
  // Cria os serviços de todos os módulos e os expõe às rotas pelo nome do módulo.
  const servicos = Object.entries(contexto.servicos);
  app.use(async (c, next) => {
    for (const [nome, servico] of servicos)
      (c.set as (k: string, v: unknown) => void)(nome, servico);
    await next();
  });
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
  for (const modulo of lista) modulo.rotas?.(app, contexto);
  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: { title: "Conferai API", version: "0.0.0" },
  });

  return app;
};
