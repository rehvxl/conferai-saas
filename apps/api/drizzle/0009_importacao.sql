CREATE SCHEMA "importacao";
--> statement-breakpoint
CREATE TABLE "importacao"."importacao" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"empresa_id" text NOT NULL,
	"arquivo" text NOT NULL,
	"formato" text NOT NULL,
	"colunas" jsonb NOT NULL,
	"lidas" integer NOT NULL,
	"aceitas" integer NOT NULL,
	"rejeitadas" integer NOT NULL,
	"linhas" jsonb NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "importacao"."importacao" ADD CONSTRAINT "importacao_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "importacao"."importacao" ADD CONSTRAINT "importacao_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "importacao_conta_empresa_idx" ON "importacao"."importacao" USING btree ("conta_id","empresa_id");