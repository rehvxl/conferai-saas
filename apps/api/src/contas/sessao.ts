import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { type Auth, type ConfigContas, criarAuth, type DependenciasAuth } from "./auth.ts";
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
  return {
    auth,
    sessaoDe,
    urlWeb: dependencias.config.urlWeb,
    config: dependencias.config,
    db: dependencias.db,
    verificarLimite,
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
