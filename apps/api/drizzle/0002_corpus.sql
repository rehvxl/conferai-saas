CREATE SCHEMA "corpus";
--> statement-breakpoint
CREATE TABLE "corpus"."documento" (
	"id" text PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"tipo" text NOT NULL,
	"norma" text NOT NULL,
	"url_fonte" text NOT NULL,
	"capturado_em" timestamp with time zone NOT NULL,
	"hash_conteudo" text NOT NULL,
	"texto_normalizado" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "corpus"."trecho" (
	"id" text PRIMARY KEY NOT NULL,
	"documento_id" text NOT NULL,
	"ordem" integer NOT NULL,
	"referencia" jsonb NOT NULL,
	"referencia_rotulo" text NOT NULL,
	"texto" text NOT NULL,
	"codigos" text[] DEFAULT '{}'::text[] NOT NULL,
	"tsvector" "tsvector" GENERATED ALWAYS AS (to_tsvector('portuguese', referencia_rotulo || ' ' || texto)) STORED
);
--> statement-breakpoint
ALTER TABLE "corpus"."trecho" ADD CONSTRAINT "trecho_documento_id_documento_id_fk" FOREIGN KEY ("documento_id") REFERENCES "corpus"."documento"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trecho_ts_idx" ON "corpus"."trecho" USING gin ("tsvector");--> statement-breakpoint
CREATE INDEX "trecho_codigos_idx" ON "corpus"."trecho" USING gin ("codigos");--> statement-breakpoint
CREATE INDEX "trecho_documento_idx" ON "corpus"."trecho" USING btree ("documento_id","ordem");