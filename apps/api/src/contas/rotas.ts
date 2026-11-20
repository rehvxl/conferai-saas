import {
  CadastroSchema,
  ConfirmarEmailSchema,
  ContaSchema,
  EmailSchema,
  EntrarSchema,
  ProblemaSchema,
  RedefinirSenhaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { Ambiente } from "../ambiente.ts";
import { TokenInvalido, traduzirErroDoAuth } from "./erros.ts";
import { exigirConta, type SessaoDaConta } from "./sessao.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];

const aceito = z.object({ email: z.string() }).meta({ id: "PedidoAceito" });

const rotas = {
  cadastro: createRoute({
    method: "post",
    path: "/contas/cadastro",
    tags: ["contas"],
    summary: "Cria uma Conta com e-mail e senha e envia o e-mail de confirmação",
    request: { body: json(CadastroSchema) },
    responses: {
      202: {
        description: "Cadastro recebido; a resposta é a mesma se o e-mail já tiver Conta",
        content: { "application/json": { schema: aceito } },
      },
      400: problema("Dados inválidos ou termos não aceitos"),
    },
  }),
  confirmarEmail: createRoute({
    method: "post",
    path: "/contas/confirmar-email",
    tags: ["contas"],
    summary: "Confirma o e-mail com o token recebido e inicia a sessão (cookie)",
    request: { body: json(ConfirmarEmailSchema) },
    responses: {
      204: { description: "E-mail confirmado e sessão iniciada" },
      400: problema("Token inválido ou expirado"),
    },
  }),
  reenviarConfirmacao: createRoute({
    method: "post",
    path: "/contas/reenviar-confirmacao",
    tags: ["contas"],
    summary: "Reenvia o e-mail de confirmação, sem revelar se a Conta existe",
    request: { body: json(EmailSchema) },
    responses: {
      202: { description: "Pedido recebido", content: { "application/json": { schema: aceito } } },
    },
  }),
  entrar: createRoute({
    method: "post",
    path: "/contas/entrar",
    tags: ["contas"],
    summary: "Entra com e-mail e senha; a sessão vai em cookie seguro",
    request: { body: json(EntrarSchema) },
    responses: {
      200: {
        description: "Sessão iniciada",
        content: { "application/json": { schema: ContaSchema } },
      },
      401: problema("E-mail ou senha incorretos"),
      403: problema("E-mail ainda não confirmado (um novo e-mail é enviado)"),
    },
  }),
  sair: createRoute({
    method: "post",
    path: "/contas/sair",
    tags: ["contas"],
    summary: "Encerra a sessão deste dispositivo",
    responses: { 204: { description: "Sessão encerrada" } },
  }),
  sairDeTodos: createRoute({
    method: "post",
    path: "/contas/sair-de-todos-os-dispositivos",
    tags: ["contas"],
    summary: "Encerra todas as sessões da Conta",
    security: sessaoRequerida,
    responses: { 204: { description: "Sessões encerradas" }, 401: problema("Sem sessão") },
  }),
  esqueciASenha: createRoute({
    method: "post",
    path: "/contas/esqueci-a-senha",
    tags: ["contas"],
    summary: "Envia o e-mail de redefinição de senha, sem revelar se a Conta existe",
    request: { body: json(EmailSchema) },
    responses: {
      202: { description: "Pedido recebido", content: { "application/json": { schema: aceito } } },
    },
  }),
  redefinirSenha: createRoute({
    method: "post",
    path: "/contas/redefinir-senha",
    tags: ["contas"],
    summary: "Define a nova senha com o token do e-mail e encerra as sessões existentes",
    request: { body: json(RedefinirSenhaSchema) },
    responses: {
      204: { description: "Senha redefinida" },
      400: problema("Token inválido ou expirado"),
    },
  }),
  eu: createRoute({
    method: "get",
    path: "/contas/eu",
    tags: ["contas"],
    summary: "Devolve a Conta da sessão",
    security: sessaoRequerida,
    responses: {
      200: {
        description: "Conta da sessão",
        content: { "application/json": { schema: ContaSchema } },
      },
      401: problema("Sem sessão"),
    },
  }),
};

const paraConta = (u: SessaoDaConta["conta"]) => ({
  id: u.id,
  nome: u.name,
  email: u.email,
  emailConfirmado: u.emailVerified,
  termosAceitosEm: u.termosAceitosEm ? new Date(u.termosAceitosEm).toISOString() : null,
});

const repassarCookies = (c: Context<Ambiente>, headers: Headers) => {
  for (const cookie of headers.getSetCookie()) c.header("set-cookie", cookie, { append: true });
};

export const registrarContas = (app: OpenAPIHono<Ambiente>) => {
  app.openAPIRegistry.registerComponent("securitySchemes", "sessao", {
    type: "apiKey",
    in: "cookie",
    name: "conferai.session_token",
  });
  app.use("/contas/eu", exigirConta);
  app.use("/contas/sair-de-todos-os-dispositivos", exigirConta);

  // Passar `request` faria o Better Auth devolver Response em vez de lançar; o CSRF é de `origem.ts`.
  const chamada = (c: Context<Ambiente>) => ({ headers: c.req.raw.headers });
  const auth = (c: Context<Ambiente>) => c.get("contas").auth.api;

  app.openapi(rotas.cadastro, async (c) => {
    const { nome, email, senha } = c.req.valid("json");
    await auth(c)
      .signUpEmail({ ...chamada(c), body: { name: nome, email, password: senha } })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.confirmarEmail, async (c) => {
    const { token } = c.req.valid("json");
    const { headers, response } = await auth(c)
      .verifyEmail({ ...chamada(c), query: { token }, returnHeaders: true })
      .catch(traduzirErroDoAuth);
    repassarCookies(c, headers);
    if (!response?.status) throw new TokenInvalido();
    return c.body(null, 204);
  });

  app.openapi(rotas.reenviarConfirmacao, async (c) => {
    const { email } = c.req.valid("json");
    await auth(c)
      .sendVerificationEmail({ ...chamada(c), body: { email } })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.entrar, async (c) => {
    const { email, senha } = c.req.valid("json");
    const { headers, response } = await auth(c)
      .signInEmail({ ...chamada(c), body: { email, password: senha }, returnHeaders: true })
      .catch(traduzirErroDoAuth);
    repassarCookies(c, headers);
    return c.json(paraConta(response.user as SessaoDaConta["conta"]), 200);
  });

  app.openapi(rotas.sair, async (c) => {
    const { headers } = await auth(c)
      .signOut({ ...chamada(c), returnHeaders: true })
      .catch(traduzirErroDoAuth);
    repassarCookies(c, headers);
    return c.body(null, 204);
  });

  app.openapi(rotas.sairDeTodos, async (c) => {
    const { headers } = await auth(c)
      .revokeSessions({ ...chamada(c), returnHeaders: true })
      .catch(traduzirErroDoAuth);
    repassarCookies(c, headers);
    return c.body(null, 204);
  });

  app.openapi(rotas.esqueciASenha, async (c) => {
    const { email } = c.req.valid("json");
    await auth(c)
      .requestPasswordReset({
        ...chamada(c),
        body: { email, redirectTo: `${c.get("contas").urlWeb}/redefinir-senha` },
      })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.redefinirSenha, async (c) => {
    const { token, novaSenha } = c.req.valid("json");
    await auth(c)
      .resetPassword({ ...chamada(c), body: { token, newPassword: novaSenha } })
      .catch(traduzirErroDoAuth);
    return c.body(null, 204);
  });

  app.openapi(rotas.eu, async (c) => {
    return c.json(paraConta(c.get("conta")), 200);
  });
};
