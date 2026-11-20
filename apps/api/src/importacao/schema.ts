import { index, integer, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";

// Schema Postgres `importacao`: o resultado de cada importação de planilha, que tem URL própria e continua
// acessível depois de sair da tela (padrão 7.3). Os Itens criados moram no `catalogo`.
export const esquema = pgSchema("importacao");

export type LinhaGuardada = {
  linha: number;
  situacao: "aceita" | "rejeitada";
  motivo: string | null;
  celulas: string[];
};

export const importacao = esquema.table(
  "importacao",
  {
    // Id opaco das rotas.
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    empresaId: text("empresa_id")
      .notNull()
      .references(() => empresaAtendida.id, { onDelete: "cascade" }),
    arquivo: text("arquivo").notNull(),
    formato: text("formato", { enum: ["csv", "xlsx"] }).notNull(),
    colunas: jsonb("colunas").$type<string[]>().notNull(),
    lidas: integer("lidas").notNull(),
    aceitas: integer("aceitas").notNull(),
    rejeitadas: integer("rejeitadas").notNull(),
    // Uma entrada por linha lida (no máximo 5.000), com o conteúdo original para corrigir a planilha.
    linhas: jsonb("linhas").$type<LinhaGuardada[]>().notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("importacao_conta_empresa_idx").on(t.contaId, t.empresaId)],
);
