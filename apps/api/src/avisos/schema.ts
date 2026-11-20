import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { item } from "../catalogo/schema.ts";
import { conta } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";
import { versao } from "../tabelas/schema.ts";

// Central de avisos por Conta (N1): registro persistente; banners contextuais usam os mesmos dados.
export const esquema = pgSchema("avisos");

export type MudancaNoItemAfetado = {
  campo: "ncm_nbs" | "c_class_trib";
  tipo: "alterado" | "removido";
};

export const aviso = esquema.table(
  "aviso",
  {
    id: text("id").primaryKey(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    tipo: text("tipo", { enum: ["nova_versao_afeta_itens", "tarefa_concluida"] }).notNull(),
    titulo: text("titulo").notNull(),
    corpo: text("corpo").notNull(),
    lido: boolean("lido").notNull().default(false),
    versaoId: uuid("versao_id").references(() => versao.id, { onDelete: "restrict" }),
    empresaId: text("empresa_id").references(() => empresaAtendida.id, { onDelete: "cascade" }),
    itemId: text("item_id").references(() => item.id, { onDelete: "set null" }),
    referencia: jsonb("referencia")
      .$type<{
        quantidadeItens?: number;
        quantidadeEmpresas?: number;
      }>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("aviso_conta_lido_criado_idx").on(t.contaId, t.lido, t.criadoEm),
    uniqueIndex("aviso_conta_nova_versao_idx")
      .on(t.contaId, t.versaoId)
      .where(sql`tipo = 'nova_versao_afeta_itens'`),
  ],
);

export const itemAfetado = esquema.table(
  "item_afetado",
  {
    avisoId: text("aviso_id")
      .notNull()
      .references(() => aviso.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => item.id, { onDelete: "cascade" }),
    empresaId: text("empresa_id")
      .notNull()
      .references(() => empresaAtendida.id, { onDelete: "cascade" }),
    mudancas: jsonb("mudancas").$type<MudancaNoItemAfetado[]>().notNull(),
  },
  (t) => [
    uniqueIndex("item_afetado_aviso_item_idx").on(t.avisoId, t.itemId),
    index("item_afetado_aviso_empresa_idx").on(t.avisoId, t.empresaId),
  ],
);
