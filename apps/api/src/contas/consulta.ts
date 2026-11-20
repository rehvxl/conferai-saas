import { and, count, desc, eq, ilike, inArray, notInArray, type SQL } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import { conta } from "./schema.ts";

export type FiltroDeContas = {
  // Parte do e-mail.
  busca?: string;
  // Só estas Contas (lista vazia: nenhuma) ou todas menos estas.
  somente?: string[];
  exceto?: string[];
  limite: number;
  deslocamento: number;
};

const escaparLike = (t: string) => t.replace(/[\\%_]/g, (c) => `\\${c}`);

// Leitura para a administração (AD1): só e-mail e data de criação, nunca dado do contador.
export const listarContas = async (
  db: ReturnType<typeof drizzle>,
  { busca, somente, exceto, limite, deslocamento }: FiltroDeContas,
) => {
  const filtros: (SQL | undefined)[] = [
    busca ? ilike(conta.email, `%${escaparLike(busca)}%`) : undefined,
    somente && somente.length > 0 ? inArray(conta.id, somente) : undefined,
    exceto && exceto.length > 0 ? notInArray(conta.id, exceto) : undefined,
  ];
  if (somente && somente.length === 0) return { linhas: [], total: 0 };
  const where = and(...filtros);
  const [linhas, [totais]] = await Promise.all([
    db
      .select({ id: conta.id, email: conta.email, criadaEm: conta.createdAt })
      .from(conta)
      .where(where)
      .orderBy(desc(conta.createdAt), conta.id)
      .limit(limite)
      .offset(deslocamento),
    db.select({ total: count() }).from(conta).where(where),
  ]);
  return { linhas, total: totais?.total ?? 0 };
};

export const emailsDe = async (db: ReturnType<typeof drizzle>, ids: string[]) => {
  if (ids.length === 0) return new Map<string, string>();
  const linhas = await db
    .select({ id: conta.id, email: conta.email })
    .from(conta)
    .where(inArray(conta.id, ids));
  return new Map(linhas.map((l) => [l.id, l.email]));
};

export const buscarConta = async (db: ReturnType<typeof drizzle>, id: string) => {
  const [linha] = await db
    .select({ id: conta.id, email: conta.email, criadaEm: conta.createdAt })
    .from(conta)
    .where(eq(conta.id, id));
  return linha ?? null;
};
