CREATE SCHEMA "avisos";
--> statement-breakpoint
CREATE TABLE "avisos"."aviso" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"tipo" text NOT NULL,
	"titulo" text NOT NULL,
	"corpo" text NOT NULL,
	"lido" boolean DEFAULT false NOT NULL,
	"versao_id" uuid,
	"empresa_id" text,
	"item_id" text,
	"referencia" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "avisos"."item_afetado" (
	"aviso_id" text NOT NULL,
	"item_id" text NOT NULL,
	"empresa_id" text NOT NULL,
	"mudancas" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "avisos"."aviso" ADD CONSTRAINT "aviso_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."aviso" ADD CONSTRAINT "aviso_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."aviso" ADD CONSTRAINT "aviso_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."aviso" ADD CONSTRAINT "aviso_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "catalogo"."item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."item_afetado" ADD CONSTRAINT "item_afetado_aviso_id_aviso_id_fk" FOREIGN KEY ("aviso_id") REFERENCES "avisos"."aviso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."item_afetado" ADD CONSTRAINT "item_afetado_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "catalogo"."item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos"."item_afetado" ADD CONSTRAINT "item_afetado_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aviso_conta_lido_criado_idx" ON "avisos"."aviso" USING btree ("conta_id","lido","criado_em");--> statement-breakpoint
CREATE UNIQUE INDEX "aviso_conta_nova_versao_idx" ON "avisos"."aviso" USING btree ("conta_id","versao_id") WHERE tipo = 'nova_versao_afeta_itens';--> statement-breakpoint
CREATE UNIQUE INDEX "item_afetado_aviso_item_idx" ON "avisos"."item_afetado" USING btree ("aviso_id","item_id");--> statement-breakpoint
CREATE INDEX "item_afetado_aviso_empresa_idx" ON "avisos"."item_afetado" USING btree ("aviso_id","empresa_id");