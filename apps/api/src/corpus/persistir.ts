import type {
  DocumentoCorpusGravado,
  ManifestoCorpus,
  TrechoCorpusGravado,
} from "@conferai/corpus";
import type postgres from "postgres";

export const persistirDocumento = async (
  sql: postgres.Sql,
  doc: DocumentoCorpusGravado,
): Promise<void> => {
  await sql`
    INSERT INTO documento (
      id, titulo, tipo, norma, url_fonte, capturado_em, hash_conteudo, texto_normalizado
    ) VALUES (
      ${doc.id},
      ${doc.titulo},
      ${doc.tipo},
      ${doc.norma},
      ${doc.urlFonte},
      ${doc.capturadoEm},
      ${doc.hashConteudo},
      ${doc.textoNormalizado}
    )
    ON CONFLICT (id) DO UPDATE SET
      titulo = EXCLUDED.titulo,
      tipo = EXCLUDED.tipo,
      norma = EXCLUDED.norma,
      url_fonte = EXCLUDED.url_fonte,
      capturado_em = EXCLUDED.capturado_em,
      hash_conteudo = EXCLUDED.hash_conteudo,
      texto_normalizado = EXCLUDED.texto_normalizado
  `;
};

export const persistirTrechos = async (
  sql: postgres.Sql,
  trechos: TrechoCorpusGravado[],
): Promise<void> => {
  if (trechos.length === 0) return;

  const documentoIds = [...new Set(trechos.map((t) => t.documentoId))];
  await sql`DELETE FROM trecho WHERE documento_id IN ${sql(documentoIds)}`;

  for (const t of trechos) {
    await sql`
      INSERT INTO trecho (
        id, documento_id, ordem, referencia, referencia_rotulo, texto, codigos
      ) VALUES (
        ${t.id},
        ${t.documentoId},
        ${t.ordem},
        ${JSON.stringify(t.referencia)}::jsonb,
        ${t.referenciaRotulo},
        ${t.texto},
        ${t.codigos}
      )
    `;
  }
};

const garantirSearchPathCorpus = async (sql: postgres.Sql): Promise<void> => {
  await sql.unsafe("set search_path to corpus, public");
};

export const carregarManifestoNoBanco = async (
  sql: postgres.Sql,
  manifesto: ManifestoCorpus,
): Promise<void> => {
  await garantirSearchPathCorpus(sql);
  for (const doc of manifesto.documentos) {
    await persistirDocumento(sql, doc);
  }
  await persistirTrechos(sql, manifesto.trechos);
};
