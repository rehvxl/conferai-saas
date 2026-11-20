CREATE TABLE "contas"."tentativa_acesso" (
	"id" text PRIMARY KEY NOT NULL,
	"acao" text NOT NULL,
	"dimensao" text NOT NULL,
	"chave" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contas"."conta" ADD COLUMN "termos_uso_versao_aceita" text;--> statement-breakpoint
ALTER TABLE "contas"."conta" ADD COLUMN "politica_privacidade_versao_aceita" text;--> statement-breakpoint
CREATE INDEX "tentativa_acesso_busca_idx" ON "contas"."tentativa_acesso" USING btree ("acao","dimensao","chave","em");