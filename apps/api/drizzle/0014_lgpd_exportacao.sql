CREATE SCHEMA "lgpd";
--> statement-breakpoint
CREATE TABLE "lgpd"."exportacao_arquivo" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"status" text NOT NULL,
	"conteudo" "bytea",
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lgpd"."exportacao_arquivo" ADD CONSTRAINT "exportacao_arquivo_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exportacao_arquivo_conta_idx" ON "lgpd"."exportacao_arquivo" USING btree ("conta_id","criado_em");