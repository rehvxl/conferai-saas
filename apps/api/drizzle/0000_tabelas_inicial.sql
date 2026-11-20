CREATE SCHEMA "tabelas";
--> statement-breakpoint
CREATE TABLE "tabelas"."aliquota_classificacao" (
	"versao_id" uuid NOT NULL,
	"classificacao_codigo" text NOT NULL,
	"tributo" text NOT NULL,
	"valor" numeric,
	"inicio_vigencia" date NOT NULL,
	"fim_vigencia" date,
	CONSTRAINT "aliquota_classificacao_versao_id_classificacao_codigo_tributo_inicio_vigencia_pk" PRIMARY KEY("versao_id","classificacao_codigo","tributo","inicio_vigencia"),
	CONSTRAINT "aliquota_classificacao_tributo_chk" CHECK ("tributo" in ('cbs', 'ibs_estadual', 'ibs_municipal'))
);
--> statement-breakpoint
CREATE TABLE "tabelas"."classificacao_tributaria" (
	"versao_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"descricao" text NOT NULL,
	"descricao_busca" text NOT NULL,
	"situacao_codigo" text NOT NULL,
	"tipo_aliquota" text NOT NULL,
	"fundamentacao_legal" text NOT NULL,
	"inicio_vigencia" date NOT NULL,
	"fim_vigencia" date,
	CONSTRAINT "classificacao_tributaria_versao_id_codigo_inicio_vigencia_pk" PRIMARY KEY("versao_id","codigo","inicio_vigencia")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."nbs" (
	"versao_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"descricao" text NOT NULL,
	"descricao_busca" text NOT NULL,
	"lc116" text,
	"inicio_vigencia" date NOT NULL,
	"fim_vigencia" date,
	"fundamentacao_legal_resumo" text,
	CONSTRAINT "nbs_versao_id_codigo_inicio_vigencia_pk" PRIMARY KEY("versao_id","codigo","inicio_vigencia")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."ncm" (
	"versao_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"descricao" text NOT NULL,
	"descricao_busca" text NOT NULL,
	"inicio_vigencia" date NOT NULL,
	"fim_vigencia" date,
	"fundamentacao_legal_resumo" text,
	CONSTRAINT "ncm_versao_id_codigo_inicio_vigencia_pk" PRIMARY KEY("versao_id","codigo","inicio_vigencia")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."situacao_tributaria" (
	"versao_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"descricao" text NOT NULL,
	"descricao_busca" text NOT NULL,
	"inicio_vigencia" date NOT NULL,
	"fim_vigencia" date,
	CONSTRAINT "situacao_tributaria_versao_id_codigo_inicio_vigencia_pk" PRIMARY KEY("versao_id","codigo","inicio_vigencia")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."versao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequencia" integer NOT NULL,
	"rotulo" text NOT NULL,
	"data_publicacao" date NOT NULL,
	"codigo_receita" text NOT NULL,
	"tag_origem" text NOT NULL,
	"commit_origem" text NOT NULL,
	"chave_origem" text NOT NULL,
	"vigente" boolean DEFAULT false NOT NULL,
	"retrato_motor" jsonb NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "versao_chave_origem_unique" UNIQUE("chave_origem")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."vinculo_nbs_classificacao" (
	"versao_id" uuid NOT NULL,
	"nbs" text NOT NULL,
	"classificacao_codigo" text NOT NULL,
	CONSTRAINT "vinculo_nbs_classificacao_versao_id_nbs_classificacao_codigo_pk" PRIMARY KEY("versao_id","nbs","classificacao_codigo")
);
--> statement-breakpoint
CREATE TABLE "tabelas"."vinculo_ncm_classificacao" (
	"versao_id" uuid NOT NULL,
	"ncm" text NOT NULL,
	"classificacao_codigo" text NOT NULL,
	CONSTRAINT "vinculo_ncm_classificacao_versao_id_ncm_classificacao_codigo_pk" PRIMARY KEY("versao_id","ncm","classificacao_codigo")
);
--> statement-breakpoint
ALTER TABLE "tabelas"."aliquota_classificacao" ADD CONSTRAINT "aliquota_classificacao_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."classificacao_tributaria" ADD CONSTRAINT "classificacao_tributaria_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."nbs" ADD CONSTRAINT "nbs_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."ncm" ADD CONSTRAINT "ncm_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."situacao_tributaria" ADD CONSTRAINT "situacao_tributaria_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."vinculo_nbs_classificacao" ADD CONSTRAINT "vinculo_nbs_classificacao_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tabelas"."vinculo_ncm_classificacao" ADD CONSTRAINT "vinculo_ncm_classificacao_versao_id_versao_id_fk" FOREIGN KEY ("versao_id") REFERENCES "tabelas"."versao"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "classificacao_busca_idx" ON "tabelas"."classificacao_tributaria" USING btree ("versao_id","descricao_busca" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "classificacao_codigo_prefix_idx" ON "tabelas"."classificacao_tributaria" USING btree ("versao_id","codigo" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "nbs_busca_idx" ON "tabelas"."nbs" USING btree ("versao_id","descricao_busca" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "nbs_codigo_prefix_idx" ON "tabelas"."nbs" USING btree ("versao_id","codigo" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "ncm_busca_idx" ON "tabelas"."ncm" USING btree ("versao_id","descricao_busca" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "ncm_codigo_prefix_idx" ON "tabelas"."ncm" USING btree ("versao_id","codigo" text_pattern_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "versao_sequencia_idx" ON "tabelas"."versao" USING btree ("sequencia");--> statement-breakpoint
CREATE INDEX "versao_vigente_idx" ON "tabelas"."versao" USING btree ("vigente") WHERE "vigente";