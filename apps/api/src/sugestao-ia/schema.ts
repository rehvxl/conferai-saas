import {
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";

export const esquema = pgSchema("sugestao_ia");

// Cache exato da sugestão (chave = hash da entrada), sem dado pessoal na chave.
export const cacheEntrada = esquema.table("cache_entrada", {
  hash: text("hash").primaryKey(),
  resultado: jsonb("resultado").notNull(),
  gravadoEm: timestamp("gravado_em", { withTimezone: true }).notNull().defaultNow(),
});

// Custo acumulado de IA por Conta e mês (calendário de Brasília).
export const orcamentoMensal = esquema.table(
  "orcamento_mensal",
  {
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    periodo: text("periodo").notNull(),
    custoUsd: numeric("custo_usd", { precision: 14, scale: 6 }).notNull().default("0"),
  },
  (t) => [primaryKey({ columns: [t.contaId, t.periodo] })],
);

// Registro mínimo por chamada (sem descrição nem prompt).
export const chamada = esquema.table(
  "chamada",
  {
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    hashEntrada: text("hash_entrada").notNull(),
    modelo: text("modelo").notNull(),
    tokensEntrada: numeric("tokens_entrada", { precision: 12, scale: 0 }).notNull(),
    tokensSaida: numeric("tokens_saida", { precision: 12, scale: 0 }).notNull(),
    custoUsd: numeric("custo_usd", { precision: 14, scale: 6 }).notNull(),
    em: timestamp("em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chamada_conta_em_idx").on(t.contaId, t.em)],
);

// Exceções ao orçamento padrão do Plano: só de acréscimo; o limite efetivo é o evento mais recente.
export const eventoOrcamento = esquema.table(
  "evento_orcamento",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    limiteUsd: numeric("limite_usd", { precision: 14, scale: 6 }),
    em: timestamp("em", { withTimezone: true }).notNull().defaultNow(),
    porContaId: text("por_conta_id").notNull(),
  },
  (t) => [index("evento_orcamento_conta_idx").on(t.contaId, t.id)],
);
