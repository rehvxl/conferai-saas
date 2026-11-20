CREATE SCHEMA "assinaturas";
--> statement-breakpoint
CREATE TABLE "assinaturas"."assinatura" (
	"conta_id" text PRIMARY KEY NOT NULL,
	"cliente_id" text NOT NULL,
	"assinatura_stripe_id" text NOT NULL,
	"status" text NOT NULL,
	"cancela_no_fim_do_periodo" boolean NOT NULL,
	"periodo_fim" timestamp with time zone,
	"pagamento_falhou_em" timestamp with time zone,
	"evento_em" timestamp with time zone NOT NULL,
	CONSTRAINT "assinatura_cliente_id_unique" UNIQUE("cliente_id")
);
--> statement-breakpoint
CREATE TABLE "assinaturas"."evento_stripe" (
	"id" text PRIMARY KEY NOT NULL,
	"tipo" text NOT NULL,
	"recebido_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assinaturas"."assinatura" ADD CONSTRAINT "assinatura_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;