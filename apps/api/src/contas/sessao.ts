import { createMiddleware } from "hono/factory";
import type { Ambiente } from "../ambiente.ts";
import { type Auth, criarAuth, type DependenciasAuth } from "./auth.ts";
import { NaoAutenticado } from "./erros.ts";

export type SessaoDaConta = {
  contaId: string;
  conta: Auth["$Infer"]["Session"]["user"];
  // Cookies renovados pelo Better Auth (sessão deslizante), a repassar na resposta.
  cookies: string[];
};

// Interface pública do módulo: o resto da API só pergunta quem é a Conta da requisição.
export const criarContas = (dependencias: DependenciasAuth) => {
  const auth = criarAuth(dependencias);
  const sessaoDe = async (headers: Headers): Promise<SessaoDaConta | null> => {
    const { headers: saida, response } = await auth.api.getSession({
      headers,
      returnHeaders: true,
    });
    return response
      ? { contaId: response.user.id, conta: response.user, cookies: saida.getSetCookie() }
      : null;
  };
  return { auth, sessaoDe, urlWeb: dependencias.config.urlWeb };
};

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
