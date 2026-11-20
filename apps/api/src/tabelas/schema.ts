import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const esquemaTabelas = pgSchema("tabelas");

export const versao = esquemaTabelas.table(
  "versao",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sequencia: integer("sequencia").notNull(),
    rotulo: text("rotulo").notNull(),
    dataPublicacao: date("data_publicacao").notNull(),
    codigoReceita: text("codigo_receita").notNull(),
    tagOrigem: text("tag_origem").notNull(),
    commitOrigem: text("commit_origem").notNull(),
    chaveOrigem: text("chave_origem").notNull().unique(),
    vigente: boolean("vigente").notNull().default(false),
    retratoMotor: jsonb("retrato_motor").notNull(),
    criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("versao_sequencia_idx").on(t.sequencia),
    index("versao_vigente_idx").on(t.vigente).where(sql`${t.vigente}`),
  ],
);

export const ncm = esquemaTabelas.table(
  "ncm",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    codigo: text("codigo").notNull(),
    descricao: text("descricao").notNull(),
    descricaoBusca: text("descricao_busca").notNull(),
    inicioVigencia: date("inicio_vigencia").notNull(),
    fimVigencia: date("fim_vigencia"),
    fundamentacaoLegalResumo: text("fundamentacao_legal_resumo"),
  },
  (t) => [
    primaryKey({ columns: [t.versaoId, t.codigo, t.inicioVigencia] }),
    index("ncm_busca_idx").using("btree", t.versaoId, sql`${t.descricaoBusca} text_pattern_ops`),
    index("ncm_codigo_prefix_idx").using("btree", t.versaoId, sql`${t.codigo} text_pattern_ops`),
  ],
);

export const nbs = esquemaTabelas.table(
  "nbs",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    codigo: text("codigo").notNull(),
    descricao: text("descricao").notNull(),
    descricaoBusca: text("descricao_busca").notNull(),
    lc116: text("lc116"),
    inicioVigencia: date("inicio_vigencia").notNull(),
    fimVigencia: date("fim_vigencia"),
    fundamentacaoLegalResumo: text("fundamentacao_legal_resumo"),
  },
  (t) => [
    primaryKey({ columns: [t.versaoId, t.codigo, t.inicioVigencia] }),
    index("nbs_busca_idx").using("btree", t.versaoId, sql`${t.descricaoBusca} text_pattern_ops`),
    index("nbs_codigo_prefix_idx").using("btree", t.versaoId, sql`${t.codigo} text_pattern_ops`),
  ],
);

export const situacaoTributaria = esquemaTabelas.table(
  "situacao_tributaria",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    codigo: text("codigo").notNull(),
    descricao: text("descricao").notNull(),
    descricaoBusca: text("descricao_busca").notNull(),
    inicioVigencia: date("inicio_vigencia").notNull(),
    fimVigencia: date("fim_vigencia"),
  },
  (t) => [primaryKey({ columns: [t.versaoId, t.codigo, t.inicioVigencia] })],
);

export const classificacaoTributaria = esquemaTabelas.table(
  "classificacao_tributaria",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    codigo: text("codigo").notNull(),
    descricao: text("descricao").notNull(),
    descricaoBusca: text("descricao_busca").notNull(),
    situacaoCodigo: text("situacao_codigo").notNull(),
    tipoAliquota: text("tipo_aliquota").notNull(),
    fundamentacaoLegal: text("fundamentacao_legal").notNull(),
    inicioVigencia: date("inicio_vigencia").notNull(),
    fimVigencia: date("fim_vigencia"),
  },
  (t) => [
    primaryKey({ columns: [t.versaoId, t.codigo, t.inicioVigencia] }),
    index("classificacao_busca_idx").using(
      "btree",
      t.versaoId,
      sql`${t.descricaoBusca} text_pattern_ops`,
    ),
    index("classificacao_codigo_prefix_idx").using(
      "btree",
      t.versaoId,
      sql`${t.codigo} text_pattern_ops`,
    ),
  ],
);

export const vinculoNcmClassificacao = esquemaTabelas.table(
  "vinculo_ncm_classificacao",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    ncm: text("ncm").notNull(),
    classificacaoCodigo: text("classificacao_codigo").notNull(),
  },
  (t) => [primaryKey({ columns: [t.versaoId, t.ncm, t.classificacaoCodigo] })],
);

export const vinculoNbsClassificacao = esquemaTabelas.table(
  "vinculo_nbs_classificacao",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    nbs: text("nbs").notNull(),
    classificacaoCodigo: text("classificacao_codigo").notNull(),
  },
  (t) => [primaryKey({ columns: [t.versaoId, t.nbs, t.classificacaoCodigo] })],
);

export const aliquotaClassificacao = esquemaTabelas.table(
  "aliquota_classificacao",
  {
    versaoId: uuid("versao_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    classificacaoCodigo: text("classificacao_codigo").notNull(),
    tributo: text("tributo").notNull(),
    valor: numeric("valor"),
    inicioVigencia: date("inicio_vigencia").notNull(),
    fimVigencia: date("fim_vigencia"),
  },
  (t) => [
    primaryKey({ columns: [t.versaoId, t.classificacaoCodigo, t.tributo, t.inicioVigencia] }),
    check(
      "aliquota_classificacao_tributo_chk",
      sql`${t.tributo} in ('cbs', 'ibs_estadual', 'ibs_municipal')`,
    ),
  ],
);

export const diffVersao = esquemaTabelas.table(
  "diff_versao",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    versaoAnteriorId: uuid("versao_anterior_id").references(() => versao.id, {
      onDelete: "restrict",
    }),
    versaoNovaId: uuid("versao_nova_id")
      .notNull()
      .references(() => versao.id, { onDelete: "restrict" }),
    resumo: jsonb("resumo").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("diff_versao_nova_idx").on(t.versaoNovaId)],
);

export const alertaOperacional = esquemaTabelas.table(
  "alerta_operacional",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tipo: text("tipo").notNull(),
    detalhes: jsonb("detalhes").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("alerta_operacional_tipo_idx").on(t.tipo, t.criadoEm)],
);

export const sincronizacaoEstado = esquemaTabelas.table(
  "sincronizacao_estado",
  {
    id: integer("id").primaryKey(),
    ultimaSucessoEm: timestamp("ultima_sucesso_em", { withTimezone: true }),
    ultimaTentativaEm: timestamp("ultima_tentativa_em", { withTimezone: true }),
    codigoReceitaConsultado: text("codigo_receita_consultado"),
    ultimoErro: text("ultimo_erro"),
  },
  (t) => [check("sincronizacao_estado_id_chk", sql`${t.id} = 1`)],
);
