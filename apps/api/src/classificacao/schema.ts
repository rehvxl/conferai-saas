import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { item } from "../catalogo/schema.ts";
import { conta } from "../contas/schema.ts";
import { empresaAtendida } from "../empresas-atendidas/schema.ts";
import { versao } from "../tabelas/schema.ts";

// Schema Postgres `classificacao`. O histórico é só de acréscimo (CODING_STANDARDS.md): cada ato (sugerir,
// corrigir, confirmar, reabrir, revisar) é uma linha nova com a foto completa do resultado, inclusive a
// Versão das tabelas. A Classificação atual de um Item é a linha mais recente dele; nada é atualizado.
export const esquema = pgSchema("classificacao");

export const registro = esquema.table(
  "registro",
  {
    // A ordem de inserção decide qual registro é o mais recente.
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    contaId: text("conta_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    empresaId: text("empresa_id")
      .notNull()
      .references(() => empresaAtendida.id, { onDelete: "cascade" }),
    // Sem `cascade`: excluir o Item não apaga histórico (o módulo `catalogo` pede, antes, que este módulo
    // libere o Item; só quem tem apenas a sugestão automática é liberado).
    itemId: text("item_id")
      .notNull()
      .references(() => item.id),
    acao: text("acao", {
      enum: ["sugerida", "a-revisar", "corrigida", "confirmada", "reaberta", "revisada"],
    }).notNull(),
    // Estado depois do ato. "A revisar" é a marca `aRevisarMotivo`, não um estado (D5).
    estado: text("estado", { enum: ["sugerida", "confirmada"] }).notNull(),
    origem: text("origem", { enum: ["regra", "ia"] }).notNull(),
    aRevisarMotivo: text("a_revisar_motivo"),
    ncmNbs: text("ncm_nbs").notNull(),
    cst: text("cst").notNull(),
    cClassTrib: text("c_class_trib").notNull(),
    // O cClassTrib existe para o NCM ou NBS na Versão (a checagem mostrada ao contador).
    vinculada: boolean("vinculada").notNull(),
    // Fundamentação legal da tabela, como publicada na Versão.
    baseLegal: text("base_legal").notNull(),
    // A Versão é imutável; rótulo e data ficam junto para o histórico se ler sem juntar tabelas.
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    versaoRotulo: text("versao_rotulo").notNull(),
    versaoData: date("versao_data", { mode: "string" }).notNull(),
    // Metadados da sugestão por IA; nulos quando a origem é a regra da tabela.
    justificativaIa: text("justificativa_ia"),
    confiancaIa: numeric("confianca_ia", { precision: 4, scale: 3 }),
    modeloIa: text("modelo_ia"),
    versaoPrompt: text("versao_prompt"),
    em: timestamp("em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("registro_item_idx").on(t.itemId, t.id),
    index("registro_conta_empresa_idx").on(t.contaId, t.empresaId),
  ],
);
