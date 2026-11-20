import { boolean, index, pgSchema, text, timestamp } from "drizzle-orm/pg-core";

// Tabelas do Better Auth no schema Postgres `contas` (cada módulo tem o seu). Os nomes das tabelas seguem o
// glossário; as colunas ficam como o Better Auth espera (inglês). `contas.conta.id` é o `contaId` que as
// tabelas de outros módulos guardam.
export const esquema = pgSchema("contas");
const instante = (nome: string) => timestamp(nome, { withTimezone: true });

export const conta = esquema.table("conta", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: instante("created_at").notNull().defaultNow(),
  updatedAt: instante("updated_at").notNull().defaultNow(),
  // Nulo só para Conta criada pelo Google, até o aceite na tela A2 (`POST /contas/aceitar-termos`).
  termosAceitosEm: instante("termos_aceitos_em"),
  termosUsoVersaoAceita: text("termos_uso_versao_aceita"),
  politicaPrivacidadeVersaoAceita: text("politica_privacidade_versao_aceita"),
});

export const sessao = esquema.table(
  "sessao",
  {
    id: text("id").primaryKey(),
    expiresAt: instante("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: instante("created_at").notNull().defaultNow(),
    updatedAt: instante("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
  },
  (t) => [index("sessao_user_id_idx").on(t.userId)],
);

// Uma linha por forma de entrar (senha, Google...) ligada à Conta.
export const credencial = esquema.table(
  "credencial",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => conta.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: instante("access_token_expires_at"),
    refreshTokenExpiresAt: instante("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: instante("created_at").notNull().defaultNow(),
    updatedAt: instante("updated_at").notNull().defaultNow(),
  },
  (t) => [index("credencial_user_id_idx").on(t.userId)],
);

export const verificacao = esquema.table(
  "verificacao",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: instante("expires_at").notNull(),
    createdAt: instante("created_at").notNull().defaultNow(),
    updatedAt: instante("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verificacao_identifier_idx").on(t.identifier)],
);

// Tentativas de acesso sensíveis (login, cadastro, etc.) para limite por IP e e-mail no Postgres (ADR 0003).
export const tentativaAcesso = esquema.table(
  "tentativa_acesso",
  {
    id: text("id").primaryKey(),
    acao: text("acao").notNull(),
    dimensao: text("dimensao").notNull(),
    chave: text("chave").notNull(),
    em: instante("em").notNull().defaultNow(),
  },
  (t) => [index("tentativa_acesso_busca_idx").on(t.acao, t.dimensao, t.chave, t.em)],
);
