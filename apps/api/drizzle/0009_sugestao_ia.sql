CREATE SCHEMA "sugestao_ia";
--> statement-breakpoint
CREATE TABLE "sugestao_ia"."cache_entrada" (
	"hash" text PRIMARY KEY NOT NULL,
	"resultado" jsonb NOT NULL,
	"gravado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sugestao_ia"."chamada" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"hash_entrada" text NOT NULL,
	"modelo" text NOT NULL,
	"tokens_entrada" numeric(12, 0) NOT NULL,
	"tokens_saida" numeric(12, 0) NOT NULL,
	"custo_usd" numeric(14, 6) NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sugestao_ia"."orcamento_mensal" (
	"conta_id" text NOT NULL,
	"periodo" text NOT NULL,
	"custo_usd" numeric(14, 6) DEFAULT '0' NOT NULL,
	CONSTRAINT "orcamento_mensal_conta_id_periodo_pk" PRIMARY KEY("conta_id","periodo")
);
--> statement-breakpoint
ALTER TABLE "sugestao_ia"."chamada" ADD CONSTRAINT "chamada_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sugestao_ia"."orcamento_mensal" ADD CONSTRAINT "orcamento_mensal_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chamada_conta_em_idx" ON "sugestao_ia"."chamada" USING btree ("conta_id","em");