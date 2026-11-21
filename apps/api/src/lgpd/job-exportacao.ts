import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import type { ContextoDeJob } from "../modulo.ts";
import { exportarTodosOsModulos } from "./orquestrador.ts";
import { exportacaoArquivo } from "./schema.ts";
import { montarZipExportacao } from "./zip.ts";

export const TIPO_JOB_EXPORTACAO_LGPD = "lgpd.exportacao";

type Payload = { exportacaoId: string; contaId: string };

export const executarExportacaoLgpd = async ({ sql, log, job }: ContextoDeJob) => {
  const payload = job.payload as Payload;
  const db = drizzle(sql);
  try {
    const { modulos } = await import("../modulos.ts");
    const partes = await exportarTodosOsModulos(payload.contaId, db, modulos);
    const zip = await montarZipExportacao(partes);
    await db
      .update(exportacaoArquivo)
      .set({ status: "pronto", conteudo: zip })
      .where(eq(exportacaoArquivo.id, payload.exportacaoId));
  } catch (err) {
    log.error({ err, exportacaoId: payload.exportacaoId }, "falha na exportação LGPD");
    await db
      .update(exportacaoArquivo)
      .set({ status: "falhou" })
      .where(eq(exportacaoArquivo.id, payload.exportacaoId));
  }
};
