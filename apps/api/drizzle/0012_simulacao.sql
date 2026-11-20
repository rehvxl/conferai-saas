CREATE SCHEMA "simulacao";
--> statement-breakpoint
CREATE TABLE "simulacao"."simulacao" (
	"id" text PRIMARY KEY NOT NULL,
	"conta_id" text NOT NULL,
	"empresa_id" text,
	"numero" integer NOT NULL,
	"versao_id" uuid NOT NULL,
	"versao_rotulo" text NOT NULL,
	"versao_data" date NOT NULL,
	"entrada" jsonb NOT NULL,
	"resultado" jsonb NOT NULL,
	"classificacao_nao_confirmada" boolean NOT NULL,
	"simulacao_original_id" text,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "simulacao"."simulacao" ADD CONSTRAINT "simulacao_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacao"."simulacao" ADD CONSTRAINT "simulacao_empresa_id_empresa_atendida_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "empresas_atendidas"."empresa_atendida"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacao"."simulacao" ADD CONSTRAINT "simulacao_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "simulacao_conta_empresa_idx" ON "simulacao"."simulacao" USING btree ("conta_id","empresa_id","id");--> statement-breakpoint
CREATE INDEX "simulacao_conta_empresa_numero_idx" ON "simulacao"."simulacao" USING btree ("conta_id","empresa_id","numero");