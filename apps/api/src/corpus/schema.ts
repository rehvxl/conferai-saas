import { sql } from "drizzle-orm";
import { customType, index, integer, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";

/** Esquema Postgres dedicado ao corpus legal (RAG). */
export const corpus = pgSchema("corpus");

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const corpusDocumento = corpus.table("documento", {
  id: text("id").primaryKey(),
  titulo: text("titulo").notNull(),
  tipo: text("tipo").notNull(),
  norma: text("norma").notNull(),
  urlFonte: text("url_fonte").notNull(),
  capturadoEm: timestamp("capturado_em", { withTimezone: true }).notNull(),
  hashConteudo: text("hash_conteudo").notNull(),
  textoNormalizado: text("texto_normalizado").notNull(),
});

export const corpusTrecho = corpus.table(
  "trecho",
  {
    id: text("id").primaryKey(),
    documentoId: text("documento_id")
      .notNull()
      .references(() => corpusDocumento.id, { onDelete: "cascade" }),
    ordem: integer("ordem").notNull(),
    referencia: jsonb("referencia").notNull(),
    referenciaRotulo: text("referencia_rotulo").notNull(),
    texto: text("texto").notNull(),
    codigos: text("codigos").array().notNull().default(sql`'{}'::text[]`),
    tsvector: tsvector("tsvector").generatedAlwaysAs(
      sql`to_tsvector('portuguese', referencia_rotulo || ' ' || texto)`,
    ),
  },
  (t) => [
    index("trecho_ts_idx").using("gin", t.tsvector),
    index("trecho_codigos_idx").using("gin", t.codigos),
    index("trecho_documento_idx").on(t.documentoId, t.ordem),
  ],
);
