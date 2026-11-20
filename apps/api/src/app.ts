import { OpenAPIHono } from "@hono/zod-openapi";
import { drizzle } from "drizzle-orm/postgres-js";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import type postgres from "postgres";
import type { Ambiente } from "./ambiente.ts";
import {
  type ConfigAssinaturas,
  criarAssinaturas,
  criarStripeSimulado,
  PRECO_SIMULADO,
  registrarAssinaturas,
  SEGREDO_SIMULADO,
} from "./assinaturas/index.ts";
import {
  type ConfigContas,
  CREDENCIAIS_SIMULADAS,
  criarContas,
  type DependenciasAuth,
  exigirOrigemConfiavel,
  type GoogleSimulado,
  registrarContas,
} from "./contas/index.ts";
import {
  contarEmpresasDaConta,
  criarEmpresasAtendidas,
  registrarEmpresasAtendidas,
} from "./empresas-atendidas/index.ts";
import { converterErro, RequisicaoInvalida, RotaNaoEncontrada } from "./erros.ts";
import type { Logger } from "./logs.ts";
import { criarPlanos, registrarPlanos } from "./planos/index.ts";
import type { Portas } from "./portas.ts";
import { registrarSaude } from "./saude.ts";
import { registrarProvedoresSimulados } from "./simulados/rotas.ts";
import { registrarRotasTabelas } from "./tabelas/rotas.ts";

export type Dependencias = {
  sql: postgres.Sql;
  log: Logger;
  // A API exige a fonte de CNPJ; o worker (que não atende rotas) não a usa.
  portas: Portas & Required<Pick<Portas, "cnpj">>;
  contas: ConfigContas;
  // Login com Google: `{ google: { clientId, clientSecret } }`. Sem isso o provedor fica desligado.
  provedoresSociais?: DependenciasAuth["provedoresSociais"];
  // Preço, segredo do webhook e URL da web; sem isso (ou sem `portas.stripe`) a Assinatura fica indisponível.
  assinaturas?: Pick<ConfigAssinaturas, "precoPro" | "segredoDoWebhook">;
  // Modo de desenvolvimento (`PROVEDORES_SIMULADOS`): Google e Stripe locais, no lugar dos reais. `google` é o
  // simulador já instalado no `fetch` (`main.ts`); o Stripe simulado entrega webhooks assinados à própria API.
  provedoresSimulados?: { google: GoogleSimulado };
  // Relógio injetável: o mês do consumo e o fim das concessões dependem dele.
  agora?: () => Date;
  // Substitui a contagem real de Empresas atendidas (arquivadas inclusive, Q12): só para o teste de Planos.
  contarEmpresas?: (contaId: string) => Promise<number>;
};

export type LimitesTentativasContas = Parameters<typeof criarContas>[0]["limitesTentativas"];

export const criarApp = ({
  sql,
  log,
  portas,
  contas: configContas,
  assinaturas: configAssinaturas,
  agora,
  contarEmpresas,
  limitesTentativas,
  provedoresSociais,
  provedoresSimulados,
}: Dependencias & { limitesTentativas?: LimitesTentativasContas }) => {
  const db = drizzle(sql);
  const contas = criarContas({
    db,
    log,
    email: portas.email,
    config: configContas,
    limitesTentativas,
    provedoresSociais: provedoresSimulados ? { google: CREDENCIAIS_SIMULADAS } : provedoresSociais,
    provedoresSimulados: !!provedoresSimulados,
  });
  // `assinaturas` é criada logo abaixo: o simulador só a chama quando uma página simulada age.
  const stripeSimulado =
    provedoresSimulados &&
    criarStripeSimulado({
      db,
      urlWeb: configContas.urlWeb,
      webhook: (corpo, assinatura) => assinaturas.processarWebhook(corpo, assinatura),
      agora,
    });
  const assinaturas = criarAssinaturas({
    db,
    log,
    contas,
    email: portas.email,
    stripe: stripeSimulado ? stripeSimulado.porta : portas.stripe,
    config: stripeSimulado
      ? {
          precoPro: PRECO_SIMULADO,
          segredoDoWebhook: SEGREDO_SIMULADO,
          urlWeb: configContas.urlWeb,
        }
      : configAssinaturas && { ...configAssinaturas, urlWeb: configContas.urlWeb },
    agora,
  });
  const planos = criarPlanos({
    db,
    contas,
    assinaturas,
    agora,
    contarEmpresas: contarEmpresas ?? ((contaId) => contarEmpresasDaConta(db, contaId)),
  });
  const empresasAtendidas = criarEmpresasAtendidas({ db, planos, cnpj: portas.cnpj });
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
  // A web chama a API de outra origem e precisa enviar o cookie de sessão.
  app.use(cors({ origin: configContas.urlWeb, credentials: true }));
  app.use(exigirOrigemConfiavel(configContas.urlWeb));
  app.use(async (c, next) => {
    c.set("contas", contas);
    c.set("planos", planos);
    c.set("empresasAtendidas", empresasAtendidas);
    c.set("assinaturas", assinaturas);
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
  registrarContas(app);
  registrarPlanos(app);
  registrarEmpresasAtendidas(app);
  registrarAssinaturas(app);
  if (provedoresSimulados && stripeSimulado)
    registrarProvedoresSimulados(app, {
      google: provedoresSimulados.google,
      stripe: stripeSimulado,
    });
  registrarRotasTabelas(app, sql);
  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: { title: "Conferai API", version: "0.0.0" },
  });

  return app;
};
