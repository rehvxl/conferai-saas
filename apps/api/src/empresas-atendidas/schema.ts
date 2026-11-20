import { index, pgSchema, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";

// Schema Postgres `empresas_atendidas`. Um CNPJ por Conta (arquivadas inclusive: arquivar não libera o CNPJ
// nem a vaga do Plano, Q12). A linha nunca é apagada pela API: arquivar só marca `arquivada_em`.
export const esquema = pgSchema("empresas_atendidas");

export const empresaAtendida = esquema.table(
  "empresa_atendida",
  {
    // Id opaco das rotas: o CNPJ nunca vai à URL (Q4).
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    // 14 caracteres, sem máscara; não muda depois do cadastro.
    cnpj: text("cnpj").notNull(),
    razaoSocial: text("razao_social").notNull(),
    nomeFantasia: text("nome_fantasia").notNull().default(""),
    cnae: text("cnae").notNull(),
    municipio: text("municipio").notNull(),
    uf: text("uf").notNull(),
    regime: text("regime", {
      enum: ["Lucro Presumido", "Lucro Real", "Simples Nacional"],
    }).notNull(),
    situacaoCadastral: text("situacao_cadastral", {
      enum: ["ativa", "suspensa", "inapta", "baixada"],
    }).notNull(),
    // Razão social e nome fantasia sem acento e em minúsculas, para a busca sem depender de extensão do banco.
    buscaNome: text("busca_nome").notNull(),
    arquivadaEm: timestamp("arquivada_em", { withTimezone: true }),
    criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadaEm: timestamp("atualizada_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("empresa_atendida_conta_cnpj_uq").on(t.contaId, t.cnpj),
    index("empresa_atendida_conta_razao_idx").on(t.contaId, t.razaoSocial),
  ],
);
