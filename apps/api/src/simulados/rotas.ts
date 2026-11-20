import {
  AcaoDaSessaoSimuladaSchema,
  AcaoDoPainelSimuladoSchema,
  AutorizarGoogleSimuladoSchema,
  ProblemaSchema,
  RetornoSimuladoSchema,
  SessaoStripeSimuladaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import type { StripeSimulado } from "../assinaturas/index.ts";
import { BASE_PATH_AUTH } from "../contas/auth.ts";
import { exigirConta, type GoogleSimulado } from "../contas/index.ts";

// Rotas do modo `PROVEDORES_SIMULADOS`: servem às telas simuladas da web (consentimento do Google, checkout e
// portal do Stripe, painel de desenvolvimento). A API só as registra com o modo ligado, que ela recusa em produção.

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});
const retorno = (descricao: string) => ({
  description: descricao,
  content: { "application/json": { schema: RetornoSimuladoSchema } },
});
const id = z.string().min(1);

const rotas = {
  autorizarGoogle: createRoute({
    method: "post",
    path: "/simulado/google/autorizar",
    tags: ["simulado"],
    summary:
      "Consentimento do Google simulado: devolve o endereço de retorno com o código do perfil",
    request: { body: json(AutorizarGoogleSimuladoSchema) },
    responses: { 200: retorno("Retorno ao callback do login com Google") },
  }),
  sessao: createRoute({
    method: "get",
    path: "/simulado/stripe/sessoes/{id}",
    tags: ["simulado"],
    summary: "Dados da página simulada do Stripe (checkout ou portal do assinante)",
    request: { params: z.object({ id }) },
    responses: {
      200: {
        description: "A sessão",
        content: { "application/json": { schema: SessaoStripeSimuladaSchema } },
      },
      404: problema("Sessão desconhecida"),
      409: problema("A Conta não tem Assinatura vigente (portal)"),
    },
  }),
  agirNaSessao: createRoute({
    method: "post",
    path: "/simulado/stripe/sessoes/{id}/{acao}",
    tags: ["simulado"],
    summary:
      "Aprova o checkout, ou cancela a Assinatura e troca o cartão no portal; dispara o webhook assinado",
    request: { params: z.object({ id, acao: AcaoDaSessaoSimuladaSchema }) },
    responses: {
      200: retorno("Para onde o navegador volta"),
      404: problema("Sessão desconhecida, ou ação que não é desta sessão"),
      409: problema("A Conta não tem Assinatura vigente (portal)"),
    },
  }),
  agirNaAssinatura: createRoute({
    method: "post",
    path: "/simulado/stripe/assinatura/{acao}",
    tags: ["simulado"],
    summary:
      "Painel de desenvolvimento: falha de pagamento ou fim do prazo de tolerância da Conta logada",
    security: [{ sessao: [] }],
    request: { params: z.object({ acao: AcaoDoPainelSimuladoSchema }) },
    responses: {
      204: { description: "Evento aplicado" },
      401: problema("Sem sessão"),
      409: problema("A Conta não tem Assinatura vigente"),
    },
  }),
};

export const registrarProvedoresSimulados = (
  app: OpenAPIHono<Ambiente>,
  { google, stripe }: { google: GoogleSimulado; stripe: StripeSimulado },
) => {
  app.use("/simulado/stripe/assinatura/*", exigirConta);

  app.openapi(rotas.autorizarGoogle, async (c) => {
    const { email, emailVerificado, nome, state } = c.req.valid("json");
    const codigo = google.autorizar({ email, emailVerificado, nome });
    // O retorno é sempre o callback da própria API: nenhum endereço vem do navegador.
    const url = new URL(`${BASE_PATH_AUTH}/callback/google`, c.get("contas").config.urlApi);
    url.search = new URLSearchParams({ code: codigo, state }).toString();
    return c.json({ url: url.toString() }, 200);
  });

  app.openapi(rotas.sessao, async (c) =>
    c.json(await stripe.descrever(c.req.valid("param").id), 200),
  );

  app.openapi(rotas.agirNaSessao, async (c) => {
    const { id, acao } = c.req.valid("param");
    return c.json({ url: await stripe.agirNaSessao(id, acao) }, 200);
  });

  app.openapi(rotas.agirNaAssinatura, async (c) => {
    await stripe.agirNaAssinatura(c.get("contaId"), c.req.valid("param").acao);
    return c.body(null, 204);
  });
};
