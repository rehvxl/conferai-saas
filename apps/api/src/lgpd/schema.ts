import { customType, index, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";

export const esquema = pgSchema("lgpd");

const bytea = customType<{ data: Uint8Array; driverData: string }>({
  dataType() {
    return "bytea";
  },
});

// Arquivo ZIP gerado pelo worker; o download autenticado vale até `expiraEm` (24 h).
export const exportacaoArquivo = esquema.table(
  "exportacao_arquivo",
  {
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pendente", "pronto", "falhou"] }).notNull(),
    conteudo: bytea("conteudo"),
    expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("exportacao_arquivo_conta_idx").on(t.contaId, t.criadoEm)],
);
