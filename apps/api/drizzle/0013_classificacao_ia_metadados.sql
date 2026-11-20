ALTER TABLE "classificacao"."registro" ADD COLUMN "justificativa_ia" text;--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD COLUMN "confianca_ia" numeric(4, 3);--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD COLUMN "modelo_ia" text;--> statement-breakpoint
ALTER TABLE "classificacao"."registro" ADD COLUMN "versao_prompt" text;