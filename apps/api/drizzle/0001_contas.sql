CREATE SCHEMA "contas";
--> statement-breakpoint
CREATE TABLE "contas"."conta" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"termos_aceitos_em" timestamp with time zone,
	CONSTRAINT "conta_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "contas"."credencial" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contas"."sessao" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "sessao_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "contas"."verificacao" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contas"."credencial" ADD CONSTRAINT "credencial_user_id_conta_id_fk" FOREIGN KEY ("user_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contas"."sessao" ADD CONSTRAINT "sessao_user_id_conta_id_fk" FOREIGN KEY ("user_id") REFERENCES "contas"."conta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credencial_user_id_idx" ON "contas"."credencial" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessao_user_id_idx" ON "contas"."sessao" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verificacao_identifier_idx" ON "contas"."verificacao" USING btree ("identifier");