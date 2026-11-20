import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { RotaNaoEncontrada } from "../erros.ts";
import { type Auth, type ConfigContas, criarAuth, type DependenciasAuth } from "./auth.ts";
import { buscarConta, emailsDe, type FiltroDeContas, listarContas } from "./consulta.ts";
import { NaoAutenticado } from "./erros.ts";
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
  const { db, config } = dependencias;
  const administradores = new Set(config.administradores);
  return {
    auth,
    sessaoDe,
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

// O `contaId` de toda consulta vem daqui (sessão), nunca do corpo ou da URL.
export const exigirConta = createMiddleware<Ambiente>(async (c, next) => {
  const sessao = await c.get("contas").sessaoDe(c.req.raw.headers);
  if (!sessao) throw new NaoAutenticado();
  c.set("contaId", sessao.contaId);
  c.set("conta", sessao.conta);
  await next();
  for (const cookie of sessao.cookies) c.header("set-cookie", cookie, { append: true });
});

// Rotas de administração: depois de `exigirConta`; para quem não é o dono, "não encontrado" (6.13).
export const exigirAdministrador = createMiddleware<Ambiente>(async (c, next) => {
  if (!c.get("contas").ehAdministrador(c.get("conta"))) throw new RotaNaoEncontrada();
  await next();
});
