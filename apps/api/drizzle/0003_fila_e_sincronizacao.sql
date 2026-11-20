CREATE SCHEMA "jobs";
--> statement-breakpoint
CREATE TABLE "jobs"."fila_job" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'pendente' NOT NULL,
	"tentativas" integer DEFAULT 0 NOT NULL,
	"max_tentativas" integer DEFAULT 5 NOT NULL,
	"agendado_para" timestamp with time zone DEFAULT now() NOT NULL,
	"reservado_em" timestamp with time zone,
	"reservado_por" text,
	"concluido_em" timestamp with time zone,
	"ultimo_erro" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tabelas"."alerta_operacional" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" text NOT NULL,
	"detalhes" jsonb NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tabelas"."diff_versao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"versao_anterior_id" uuid,
	"versao_nova_id" uuid NOT NULL,
	"resumo" jsonb NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tabelas"."sincronizacao_estado" (
	"id" integer PRIMARY KEY NOT NULL,
	"ultima_sucesso_em" timestamp with time zone,
	"ultima_tentativa_em" timestamp with time zone,
	"codigo_receita_consultado" text,
	"ultimo_erro" text,
	CONSTRAINT "sincronizacao_estado_id_chk" CHECK ("tabelas"."sincronizacao_estado"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "tabelas"."diff_versao" ADD CONSTRAINT "diff_versao_versao_anterior_id_versao_id_fk" FOREIGN KEY ("versao_anterior_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."diff_versao" ADD CONSTRAINT "diff_versao_versao_nova_id_versao_id_fk" FOREIGN KEY ("versao_nova_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fila_job_reserva_idx" ON "jobs"."fila_job" USING btree ("status","agendado_para") WHERE "jobs"."fila_job"."status" = 'pendente';--> statement-breakpoint
CREATE INDEX "fila_job_tipo_status_idx" ON "jobs"."fila_job" USING btree ("tipo","status");--> statement-breakpoint
CREATE INDEX "alerta_operacional_tipo_idx" ON "tabelas"."alerta_operacional" USING btree ("tipo","criado_em");--> statement-breakpoint
CREATE UNIQUE INDEX "diff_versao_nova_idx" ON "tabelas"."diff_versao" USING btree ("versao_nova_id");