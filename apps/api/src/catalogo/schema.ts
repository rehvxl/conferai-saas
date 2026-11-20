import { index, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";

// Schema Postgres `catalogo`. Itens por Empresa atendida; o estado da Classificação não mora aqui: vem do
// módulo `classificacao` (#30), e até lá todo Item está "sem Classificação".
export const esquema = pgSchema("catalogo");

export const item = esquema.table(
  "item",
  {
    // Id opaco das rotas.
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    empresaId: text("empresa_id")
      .notNull()
      .references(() => empresaAtendida.id, { onDelete: "cascade" }),
    descricao: text("descricao").notNull(),
    tipo: text("tipo", { enum: ["mercadoria", "servico"] }).notNull(),
    // NCM (8) ou NBS (9) sem máscara; nulo quando o contador não informou.
    codigo: text("codigo"),
    unidade: text("unidade").notNull(),
    // Descrição sem acento e em minúsculas, para a busca sem depender de extensão do banco.
    buscaDescricao: text("busca_descricao").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("item_conta_empresa_descricao_idx").on(t.contaId, t.empresaId, t.descricao)],
);
