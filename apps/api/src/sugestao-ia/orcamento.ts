import type { PlanoId } from "@conferai/contratos";
import { desc, eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import { ORCAMENTO_IA_USD_MENSAL } from "./configuracao.ts";
import { eventoOrcamento } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;

export const limiteEfetivoUsd = async (db: Db, contaId: string, plano: PlanoId) => {
  const [ultimo] = await db
    .select({ limiteUsd: eventoOrcamento.limiteUsd })
    .from(eventoOrcamento)
    .where(eq(eventoOrcamento.contaId, contaId))
    .orderBy(desc(eventoOrcamento.id))
    .limit(1);
  if (ultimo?.limiteUsd != null) {
    return { limite: Number(ultimo.limiteUsd), personalizado: true };
  }
  return { limite: ORCAMENTO_IA_USD_MENSAL[plano], personalizado: false };
};

export const limitePadraoDoPlano = (plano: PlanoId) => ORCAMENTO_IA_USD_MENSAL[plano];
