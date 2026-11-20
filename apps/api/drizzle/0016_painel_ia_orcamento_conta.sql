CREATE TABLE "sugestao_ia"."evento_orcamento" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sugestao_ia"."evento_orcamento_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conta_id" text NOT NULL,
	"limite_usd" numeric(14, 6),
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	"por_conta_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sugestao_ia"."evento_orcamento" ADD CONSTRAINT "evento_orcamento_conta_id_conta_id_fk" FOREIGN KEY ("conta_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "evento_orcamento_conta_idx" ON "sugestao_ia"."evento_orcamento" USING btree ("conta_id","id");