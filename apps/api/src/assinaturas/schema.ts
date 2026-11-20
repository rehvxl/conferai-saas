import { boolean, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { conta } from "../contas/schema.ts";

// Schema Postgres `assinaturas`: espelho do que o Stripe disse por webhook. Nada aqui é escrito por rota
// do contador; o estado da Assinatura vem só de evento verificado.
export const esquema = pgSchema("assinaturas");

// Uma Assinatura por Conta: quem assina de novo depois de cancelar substitui a linha.
export const assinatura = esquema.table("assinatura", {
  contaId: text("conta_id")
    .primaryKey()
    .references(() => conta.id, { onDelete: "cascade" }),
  clienteId: text("cliente_id").notNull().unique(),
  assinaturaStripeId: text("assinatura_stripe_id").notNull(),
  // Status do Stripe, como veio: active, trialing, past_due, unpaid, canceled, incomplete...
  status: text("status").notNull(),
  cancelaNoFimDoPeriodo: boolean("cancela_no_fim_do_periodo").notNull(),
  periodoFim: timestamp("periodo_fim", { withTimezone: true }),
  // Quando o pagamento falhou pela primeira vez nesta falha (nulo quando em dia): abre o prazo de tolerância.
  pagamentoFalhouEm: timestamp("pagamento_falhou_em", { withTimezone: true }),
  // Instante (do Stripe) do último evento aplicado: evento mais antigo que ele chegou fora de ordem e é ignorado.
  eventoEm: timestamp("evento_em", { withTimezone: true }).notNull(),
});

// Eventos já aplicados: o id do Stripe é a chave de idempotência (o mesmo evento chega mais de uma vez).
export const eventoStripe = esquema.table("evento_stripe", {
  id: text("id").primaryKey(),
  tipo: text("tipo").notNull(),
  recebidoEm: timestamp("recebido_em", { withTimezone: true }).notNull().defaultNow(),
});
