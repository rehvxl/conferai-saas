import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { RotaNaoEncontrada } from "../erros.ts";
import { type Auth, type ConfigContas, criarAuth, type DependenciasAuth } from "./auth.ts";
import { buscarConta, emailsDe, type FiltroDeContas, listarContas } from "./consulta.ts";
import { NaoAutenticado, TermosNaoAceitos } from "./erros.ts";
import {
  type AcaoLimite,
  criarVerificadorDeLimite,
  LIMITES_PADRAO,
  type LimitePorAcao,
} from "./limite-tentativas.ts";

export type SessaoDaConta = {
  contaId: string;
  conta: Auth["$Infer"]["Session"]["user"];
  // Cookies renovados pelo Better Auth (sessão deslizante), a repassar na resposta.
  cookies: string[];
};

export type DependenciasContas = DependenciasAuth & {
  limitesTentativas?: Partial<Record<AcaoLimite, LimitePorAcao>>;
  // Modo de desenvolvimento: o login com Google passa pela tela de consentimento simulada.
  provedoresSimulados?: boolean;
};

// Interface pública do módulo: o resto da API só pergunta quem é a Conta da requisição.
export const criarContas = (dependencias: DependenciasContas) => {
  const auth = criarAuth(dependencias);
  const verificarLimite = criarVerificadorDeLimite({
    db: dependencias.db,
    limites: { ...LIMITES_PADRAO, ...dependencias.limitesTentativas },
  });
  const sessaoDe = async (headers: Headers): Promise<SessaoDaConta | null> => {
    const { headers: saida, response } = await auth.api.getSession({
      headers,
      returnHeaders: true,
    });
    return response
      ? { contaId: response.user.id, conta: response.user, cookies: saida.getSetCookie() }
      : null;
  };
  // "senha" e "google" são as formas de entrar ligadas à Conta (a linha `credencial` de cada uma).
  const entradasDe = async (contaId: string) => {
    const { internalAdapter } = await auth.$context;
    const ligadas = (await internalAdapter.findAccounts(contaId)).map((a) => a.providerId);
    return (["credential", "google"] as const)
      .filter((p) => ligadas.includes(p))
      .map((p) => (p === "credential" ? ("senha" as const) : p));
  };
  const { db, config } = dependencias;
  const administradores = new Set(config.administradores);
  return {
    auth,
    sessaoDe,
    entradasDe,
    googleAtivo: !!dependencias.provedoresSociais?.google,
    simulado: !!dependencias.provedoresSimulados,
    urlWeb: config.urlWeb,
    config,
    db,
    verificarLimite,
    // O papel vem só da configuração; e-mail não confirmado nunca é administrador.
    ehAdministrador: (c: { email: string; emailVerified: boolean }) =>
      c.emailVerified && administradores.has(c.email.toLowerCase()),
    listarContas: (filtro: FiltroDeContas) => listarContas(db, filtro),
    buscarConta: (id: string) => buscarConta(db, id),
    emailsDe: (ids: string[]) => emailsDe(db, ids),
  };
};

export type { ConfigContas };

export type Contas = ReturnType<typeof criarContas>;

// Só identifica a Conta pela sessão. Serve às rotas que a Conta precisa usar antes de aceitar os termos
// (a própria Conta, o aceite, sair). Todo o resto usa `exigirConta`.
export const exigirSessao = createMiddleware<Ambiente>(async (c, next) => {
  const sessao = await c.get("contas").sessaoDe(c.req.raw.headers);
  if (!sessao) throw new NaoAutenticado();
  c.set("contaId", sessao.contaId);
  c.set("conta", sessao.conta);
  await next();
  for (const cookie of sessao.cookies) c.header("set-cookie", cookie, { append: true });
});

// O `contaId` de toda consulta vem daqui (sessão), nunca do corpo ou da URL. Conta criada pelo Google
// só passa depois do primeiro aceite dos termos (versão nova pede novo aceite, mas não bloqueia a API).
export const exigirConta = createMiddleware<Ambiente>((c, next) =>
  exigirSessao(c, async () => {
    if (!c.get("conta").termosAceitosEm) throw new TermosNaoAceitos();
    await next();
  }),
);

// Rotas de administração: depois de `exigirConta`; para quem não é o dono, "não encontrado" (6.13).
export const exigirAdministrador = createMiddleware<Ambiente>(async (c, next) => {
  if (!c.get("contas").ehAdministrador(c.get("conta"))) throw new RotaNaoEncontrada();
  await next();
});
