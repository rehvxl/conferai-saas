import {
  AceitarTermosSchema,
  CadastroSchema,
  ConfirmarEmailSchema,
  ContaSchema,
  EmailSchema,
  EntrarComGoogleSchema,
  EntrarSchema,
  ProblemaSchema,
  ProvedoresSchema,
  RedefinirSenhaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { Ambiente } from "../ambiente.ts";
import { BASE_PATH_AUTH } from "./auth.ts";
import {
  LimiteDeTentativas,
  ProvedorIndisponivel,
  TokenInvalido,
  traduzirErroDoAuth,
} from "./erros.ts";
import { urlDoConsentimentoSimulado } from "./google-simulado.ts";
import { type AcaoLimite, ipDaRequisicao } from "./limite-tentativas.ts";
import { exigirSessao, type SessaoDaConta } from "./sessao.ts";
import { registrarAceiteDosTermos, termosPendentes } from "./termos.ts";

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
      429: problema("Muitas tentativas; tente de novo em instantes"),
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
      429: problema("Muitas tentativas; tente de novo em instantes"),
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
      429: problema("Muitas tentativas; tente de novo em instantes"),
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
      429: problema("Muitas tentativas; tente de novo em instantes"),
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
      429: problema("Muitas tentativas; tente de novo em instantes"),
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
      429: problema("Muitas tentativas; tente de novo em instantes"),
    },
  }),
  aceitarTermos: createRoute({
    method: "post",
    path: "/contas/aceitar-termos",
    tags: ["contas"],
    summary: "Registra o aceite da versão vigente dos termos de uso e da política de privacidade",
    security: sessaoRequerida,
    request: { body: json(AceitarTermosSchema) },
    responses: {
      200: {
        description: "Aceite registrado",
        content: { "application/json": { schema: ContaSchema } },
      },
      400: problema("Aceite dos termos é obrigatório"),
      401: problema("Sem sessão"),
    },
  }),
  provedores: createRoute({
    method: "get",
    path: "/contas/provedores",
    tags: ["contas"],
    summary: "Diz quais formas de entrar com provedor externo estão ligadas",
    responses: {
      200: {
        description: "Provedores disponíveis",
        content: { "application/json": { schema: ProvedoresSchema } },
      },
    },
  }),
  entrarComGoogle: createRoute({
    method: "post",
    path: "/contas/google",
    tags: ["contas"],
    summary: "Inicia o login com Google e devolve a URL do Google para onde a web redireciona",
    request: { body: json(EntrarComGoogleSchema) },
    responses: {
      200: {
        description: "URL de autorização do Google",
        content: { "application/json": { schema: z.object({ url: z.string() }) } },
      },
      404: problema("Login com Google não configurado"),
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

const paraConta = async (u: SessaoDaConta["conta"], contas: Ambiente["Variables"]["contas"]) => ({
  id: u.id,
  nome: u.name,
  email: u.email,
  emailConfirmado: u.emailVerified,
  termosAceitosEm: u.termosAceitosEm ? new Date(u.termosAceitosEm).toISOString() : null,
  administrador: contas.ehAdministrador(u),
  termosUsoVersaoAceita: u.termosUsoVersaoAceita ?? null,
  politicaPrivacidadeVersaoAceita: u.politicaPrivacidadeVersaoAceita ?? null,
  termosPendentes: termosPendentes(u, contas.config),
  entradas: await contas.entradasDe(u.id),
});

const exigirLimite = async (c: Context<Ambiente>, acao: AcaoLimite, email?: string) => {
  const { verificarLimite, config } = c.get("contas");
  const aguardar = await verificarLimite(acao, ipDaRequisicao(c, config.proxyConfiavel), email);
  if (aguardar != null) throw new LimiteDeTentativas(aguardar);
};

const repassarCookies = (c: Context<Ambiente>, headers: Headers) => {
  for (const cookie of headers.getSetCookie()) c.header("set-cookie", cookie, { append: true });
};

export const registrarContas = (app: OpenAPIHono<Ambiente>) => {
  app.openAPIRegistry.registerComponent("securitySchemes", "sessao", {
    type: "apiKey",
    in: "cookie",
    name: "conferai.session_token",
  });
  // Estas rotas servem à Conta que ainda não aceitou os termos (Google): `exigirSessao`, não `exigirConta`.
  app.use("/contas/eu", exigirSessao);
  app.use("/contas/aceitar-termos", exigirSessao);
  app.use("/contas/sair-de-todos-os-dispositivos", exigirSessao);

  // Passar `request` faria o Better Auth devolver Response em vez de lançar; o CSRF é de `origem.ts`.
  const chamada = (c: Context<Ambiente>) => ({ headers: c.req.raw.headers });
  const auth = (c: Context<Ambiente>) => c.get("contas").auth.api;

  app.openapi(rotas.cadastro, async (c) => {
    const { nome, email, senha } = c.req.valid("json");
    await exigirLimite(c, "cadastro", email);
    await auth(c)
      .signUpEmail({ ...chamada(c), body: { name: nome, email, password: senha } })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.confirmarEmail, async (c) => {
    await exigirLimite(c, "confirmar_email");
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
    await exigirLimite(c, "reenviar_confirmacao", email);
    await auth(c)
      .sendVerificationEmail({ ...chamada(c), body: { email } })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.entrar, async (c) => {
    const { email, senha } = c.req.valid("json");
    await exigirLimite(c, "entrar", email);
    const { headers, response } = await auth(c)
      .signInEmail({ ...chamada(c), body: { email, password: senha }, returnHeaders: true })
      .catch(traduzirErroDoAuth);
    repassarCookies(c, headers);
    return c.json(await paraConta(response.user as SessaoDaConta["conta"], c.get("contas")), 200);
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
    await exigirLimite(c, "esqueci_a_senha", email);
    await auth(c)
      .requestPasswordReset({
        ...chamada(c),
        body: { email, redirectTo: `${c.get("contas").urlWeb}/redefinir-senha` },
      })
      .catch(traduzirErroDoAuth);
    return c.json({ email }, 202);
  });

  app.openapi(rotas.redefinirSenha, async (c) => {
    await exigirLimite(c, "redefinir_senha");
    const { token, novaSenha } = c.req.valid("json");
    await auth(c)
      .resetPassword({ ...chamada(c), body: { token, newPassword: novaSenha } })
      .catch(traduzirErroDoAuth);
    return c.body(null, 204);
  });

  app.openapi(rotas.provedores, (c) => {
    const { googleAtivo, simulado } = c.get("contas");
    return c.json({ google: googleAtivo, simulado }, 200);
  });

  app.openapi(rotas.entrarComGoogle, async (c) => {
    const { proximo } = c.req.valid("json");
    const { urlWeb, googleAtivo, simulado } = c.get("contas");
    if (!googleAtivo) throw new ProvedorIndisponivel();
    const destino = proximo ?? "/empresas";
    const { headers, response } = await auth(c)
      .signInSocial({
        ...chamada(c),
        returnHeaders: true,
        body: {
          provider: "google",
          disableRedirect: true,
          callbackURL: `${urlWeb}${destino}`,
          // Conta nova passa pelo aceite dos termos (A2) antes de seguir para o destino.
          newUserCallbackURL: `${urlWeb}/cadastro/termos?proximo=${encodeURIComponent(destino)}`,
          // O Better Auth acrescenta `?error=<código>`; a tela Entrar mostra o aviso.
          errorCallbackURL: `${urlWeb}/entrar`,
        },
      })
      .catch(traduzirErroDoAuth);
    // O cookie de `state` do OAuth tem de voltar ao navegador para o callback validar.
    repassarCookies(c, headers);
    if (!response.url) throw new ProvedorIndisponivel();
    return c.json(
      { url: simulado ? urlDoConsentimentoSimulado(response.url, urlWeb) : response.url },
      200,
    );
  });

  // O callback do Google é o único endpoint do handler do Better Auth exposto. As demais rotas dele
  // (cadastro, login, recuperação) ficariam sem contrato, sem limite de tentativas e revelariam se um
  // e-mail tem Conta.
  app.get(`${BASE_PATH_AUTH}/callback/google`, (c) => {
    if (!c.get("contas").googleAtivo) throw new ProvedorIndisponivel();
    return c.get("contas").auth.handler(c.req.raw);
  });

  app.openapi(rotas.aceitarTermos, async (c) => {
    c.req.valid("json");
    const aceiteEm = await registrarAceiteDosTermos(
      c.get("contas").db,
      c.get("contaId"),
      c.get("contas").config,
    );
    const conta = c.get("conta");
    return c.json(
      await paraConta(
        {
          ...conta,
          termosAceitosEm: aceiteEm,
          termosUsoVersaoAceita: c.get("contas").config.termosUsoVersao,
          politicaPrivacidadeVersaoAceita: c.get("contas").config.politicaPrivacidadeVersao,
        },
        c.get("contas"),
      ),
      200,
    );
  });

  app.openapi(rotas.eu, async (c) => {
    return c.json(await paraConta(c.get("conta"), c.get("contas")), 200);
  });
};
