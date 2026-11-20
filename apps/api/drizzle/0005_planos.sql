CREATE SCHEMA "planos";
--> statement-breakpoint
CREATE TABLE "planos"."consumo" (
	"conta_id" text NOT NULL,
	"periodo" date NOT NULL,
	"recurso" text NOT NULL,
	"usadas" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "consumo_conta_id_periodo_recurso_pk" PRIMARY KEY("conta_id","periodo","recurso")
);
--> statement-breakpoint
CREATE TABLE "planos"."evento_de_concessao" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "planos"."evento_de_concessao_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conta_id" text NOT NULL,
	"acao" text NOT NULL,
	"plano" text NOT NULL,
	"motivo" text NOT NULL,
	"fim_em" date,
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	"por_conta_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "planos"."consumo" ADD CONSTRAINT "consumo_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planos"."evento_de_concessao" ADD CONSTRAINT "evento_de_concessao_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "evento_de_concessao_conta_idx" ON "planos"."evento_de_concessao" USING btree ("conta_id","id");