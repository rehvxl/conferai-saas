import { eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { ConfigContas } from "./auth.ts";
import { conta } from "./schema.ts";

type UsuarioComTermos = {
  termosAceitosEm?: Date | string | null;
  termosUsoVersaoAceita?: string | null;
  politicaPrivacidadeVersaoAceita?: string | null;
};

export const termosPendentes = (usuario: UsuarioComTermos, config: ConfigContas): boolean =>
  usuario.termosAceitosEm == null ||
  usuario.termosUsoVersaoAceita !== config.termosUsoVersao ||
  usuario.politicaPrivacidadeVersaoAceita !== config.politicaPrivacidadeVersao;

export const registrarAceiteDosTermos = async (
  db: ReturnType<typeof drizzle>,
  contaId: string,
  config: ConfigContas,
) => {
  const agora = new Date();
  await db
    .update(conta)
    .set({
      termosAceitosEm: agora,
      termosUsoVersaoAceita: config.termosUsoVersao,
      politicaPrivacidadeVersaoAceita: config.politicaPrivacidadeVersao,
      updatedAt: agora,
    })
    .where(eq(conta.id, contaId));
  return agora;
};
