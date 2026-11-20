import { date, index, integer, pgSchema, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";

// Schema Postgres `planos`. O Plano da Conta é derivado: sem Assinatura nem concessão ativa é o Gratuito, então
// só guardamos o que foge do padrão (concessões, e a Assinatura do #26) e o consumo.
export const esquema = pgSchema("planos");

// Histórico só de acréscimo das Contas de teste: conceder e revogar são linhas novas. O estado atual de
// uma Conta é o seu evento mais recente (concedida e não vencida = Conta de teste).
export const eventoDeConcessao = esquema.table(
  "evento_de_concessao",
  {
    // A ordem de inserção decide qual evento é o mais recente (dois no mesmo instante não empatam).
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    acao: text("acao", { enum: ["concedida", "revogada"] }).notNull(),
    plano: text("plano", { enum: ["pro"] }).notNull(),
    motivo: text("motivo").notNull(),
    // Último dia da concessão (data civil); nulo até revogar. Só vale em "concedida".
    fimEm: date("fim_em", { mode: "string" }),
    em: timestamp("em", { withTimezone: true }).notNull().defaultNow(),
    // Quem agiu: a Conta do dono. Sem chave estrangeira para o histórico sobreviver à saída dela.
    porContaId: text("por_conta_id").notNull(),
  },
  (t) => [index("evento_de_concessao_conta_idx").on(t.contaId, t.id)],
);

// Consumo mensal contado no servidor: uma linha por Conta, mês (primeiro dia, Brasília) e recurso.
export const consumo = esquema.table(
  "consumo",
  {
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    periodo: date("periodo", { mode: "string" }).notNull(),
    recurso: text("recurso", { enum: ["classificacao", "simulacao"] }).notNull(),
    usadas: integer("usadas").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.contaId, t.periodo, t.recurso] })],
);
