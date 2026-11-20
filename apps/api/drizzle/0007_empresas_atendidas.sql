CREATE SCHEMA "empresas_atendidas";
--> statement-breakpoint
CREATE TABLE "empresas_atendidas"."empresa_atendida" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"cnpj" text NOT NULL,
	"razao_social" text NOT NULL,
	"nome_fantasia" text DEFAULT '' NOT NULL,
	"cnae" text NOT NULL,
	"municipio" text NOT NULL,
	"uf" text NOT NULL,
	"regime" text NOT NULL,
	"situacao_cadastral" text NOT NULL,
	"busca_nome" text NOT NULL,
	"arquivada_em" timestamp with time zone,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizada_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "empresas_atendidas"."empresa_atendida" ADD CONSTRAINT "empresa_atendida_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "empresa_atendida_conta_cnpj_uq" ON "empresas_atendidas"."empresa_atendida" USING btree ("conta_id","cnpj");--> statement-breakpoint
CREATE INDEX "empresa_atendida_conta_razao_idx" ON "empresas_atendidas"."empresa_atendida" USING btree ("conta_id","razao_social");