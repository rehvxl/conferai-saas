import { randomUUID } from "node:crypto";
import { getConnInfo } from "@hono/node-server/conninfo";
import { and, eq, gt, sql } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { Context } from "hono";
import type { Ambiente } from "../ambiente.ts";
import { tentativaAcesso } from "./schema.ts";

export type AcaoLimite =
  | "cadastro"
  | "confirmar_email"
  | "entrar"
  | "esqueci_a_senha"
  | "redefinir_senha"
  | "reenviar_confirmacao";

export type LimitePorAcao = { maximo: number; janelaSegundos: number };

export const LIMITES_PADRAO: Record<AcaoLimite, LimitePorAcao> = {
  cadastro: { maximo: 5, janelaSegundos: 60 * 60 },
  confirmar_email: { maximo: 20, janelaSegundos: 60 * 60 },
  entrar: { maximo: 20, janelaSegundos: 15 * 60 },
  esqueci_a_senha: { maximo: 5, janelaSegundos: 60 * 60 },
  redefinir_senha: { maximo: 10, janelaSegundos: 60 * 60 },
  reenviar_confirmacao: { maximo: 5, janelaSegundos: 60 * 60 },
};

const IP_LOCAL = "127.0.0.1";

export const ipDaRequisicao = (c: Context<Ambiente>, proxyConfiavel: boolean): string => {
  if (proxyConfiavel) {
    const encaminhado = c.req.header("x-forwarded-for");
    if (encaminhado) return encaminhado.split(",")[0]?.trim() || IP_LOCAL;
    const real = c.req.header("x-real-ip");
    if (real) return real.trim();
  }
  try {
    const { remote } = getConnInfo(c);
    return remote.address ?? IP_LOCAL;
  } catch {
    return IP_LOCAL;
  }
};

type VerificarLimite = {
  db: ReturnType<typeof drizzle>;
  limites: Record<AcaoLimite, LimitePorAcao>;
};

/** Registra a tentativa e falha se IP ou e-mail ultrapassarem o limite na janela deslizante. */
export const criarVerificadorDeLimite = ({ db, limites }: VerificarLimite) => {
  const registrar = async (
    acao: AcaoLimite,
    dimensao: "ip" | "email",
    chave: string,
    { maximo, janelaSegundos }: LimitePorAcao,
  ) => {
    const limiar = sql`now() - (${janelaSegundos} * interval '1 second')`;
    await db.insert(tentativaAcesso).values({
      id: randomUUID(),
      acao,
      dimensao,
      chave,
    });
    const [contagem] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(tentativaAcesso)
      .where(
        and(
          eq(tentativaAcesso.acao, acao),
          eq(tentativaAcesso.dimensao, dimensao),
          eq(tentativaAcesso.chave, chave),
          gt(tentativaAcesso.em, limiar),
        ),
      );
    if ((contagem?.total ?? 0) <= maximo) return null;
    const [maisAntiga] = await db
      .select({ em: tentativaAcesso.em })
      .from(tentativaAcesso)
      .where(
        and(
          eq(tentativaAcesso.acao, acao),
          eq(tentativaAcesso.dimensao, dimensao),
          eq(tentativaAcesso.chave, chave),
          gt(tentativaAcesso.em, limiar),
        ),
      )
      .orderBy(tentativaAcesso.em)
      .limit(1);
    const aguardar =
      maisAntiga?.em != null
        ? Math.max(
            1,
            Math.ceil((maisAntiga.em.getTime() + janelaSegundos * 1000 - Date.now()) / 1000),
          )
        : janelaSegundos;
    return aguardar;
  };

  return async (acao: AcaoLimite, ip: string, email?: string) => {
    const limite = limites[acao];
    const porIp = await registrar(acao, "ip", ip, limite);
    if (porIp != null) return porIp;
    if (email) {
      const porEmail = await registrar(acao, "email", email.toLowerCase(), limite);
      if (porEmail != null) return porEmail;
    }
    return null;
  };
};

export type VerificadorDeLimite = ReturnType<typeof criarVerificadorDeLimite>;
