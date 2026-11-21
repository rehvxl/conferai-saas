CREATE SCHEMA "catalogo";
--> statement-breakpoint
CREATE TABLE "catalogo"."item" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"empresa_id" text NOT NULL,
	"descricao" text NOT NULL,
	"tipo" text NOT NULL,
	"codigo" text,
	"unidade" text NOT NULL,
	"busca_descricao" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalogo"."item" ADD CONSTRAINT "item_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalogo"."item" ADD CONSTRAINT "item_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_conta_empresa_descricao_idx" ON "catalogo"."item" USING btree ("conta_id","empresa_id","descricao");