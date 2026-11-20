import type { EntradaSimulacao, ResultadoSimulacao } from "@conferai/contratos";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";
import { versao } from "../tabelas/schema.ts";

// Schema Postgres `simulacao`. Cada Simulação gravada é imutável; refazer cria outra linha com `simulacao_original_id`.
export const esquema = pgSchema("simulacao");

export const simulacao = esquema.table(
  "simulacao",
  {
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    empresaId: text("empresa_id").references(() => empresaAtendida.id, { onDelete: "cascade" }),
    numero: integer("numero").notNull(),
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    versaoRotulo: text("versao_rotulo").notNull(),
    versaoData: date("versao_data", { mode: "string" }).notNull(),
    entrada: jsonb("entrada").$type<EntradaSimulacao>().notNull(),
    resultado: jsonb("resultado").$type<ResultadoSimulacao>().notNull(),
    classificacaoNaoConfirmada: boolean("classificacao_nao_confirmada").notNull(),
    simulacaoOriginalId: text("simulacao_original_id"),
    criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("simulacao_conta_empresa_idx").on(t.contaId, t.empresaId, t.id),
    index("simulacao_conta_empresa_numero_idx").on(t.contaId, t.empresaId, t.numero),
  ],
);
