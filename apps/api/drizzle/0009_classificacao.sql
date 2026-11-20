CREATE SCHEMA "classificacao";
--> statement-breakpoint
CREATE TABLE "classificacao"."registro" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "classificacao"."registro_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conta_id" text NOT NULL,
	"empresa_id" text NOT NULL,
	"item_id" text NOT NULL,
	"acao" text NOT NULL,
	"estado" text NOT NULL,
	"origem" text NOT NULL,
	"a_revisar_motivo" text,
	"ncm_nbs" text NOT NULL,
	"cst" text NOT NULL,
	"c_class_trib" text NOT NULL,
	"vinculada" boolean NOT NULL,
	"base_legal" text NOT NULL,
	"versao_id" uuid NOT NULL,
	"versao_rotulo" text NOT NULL,
	"versao_data" date NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD CONSTRAINT "registro_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD CONSTRAINT "registro_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD CONSTRAINT "registro_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "catalogo"."item"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD CONSTRAINT "registro_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registro_item_idx" ON "classificacao"."registro" USING btree ("item_id","id");--> statement-breakpoint
CREATE INDEX "registro_conta_empresa_idx" ON "classificacao"."registro" USING btree ("conta_id","empresa_id");