import type { ReferenciaLegal, ResultadoBuscaTrecho } from "@conferai/corpus";
import type postgres from "postgres";

export type ParametrosBuscaCorpus = {
  consulta: string;
  limite?: number;
};

const normalizarConsulta = (consulta: string): string => consulta.trim();

const codigoParaFiltro = (consulta: string): string | null => {
  const q = consulta.trim();
  if (/^cClassTrib:\d{6}$/i.test(q)) return q.replace(/^cClassTrib:/i, "cClassTrib:");
  if (/^\d{6}$/.test(q)) return `cClassTrib:${q}`;
  if (/^NCM:\d{4}\.\d{2}\.\d{2}$/i.test(q)) return q.replace(/^NCM:/i, "NCM:");
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(q)) return `NCM:${q}`;
  if (/^\d{8}$/.test(q)) {
    const v = q;
    return `NCM:${v.slice(0, 4)}.${v.slice(4, 6)}.${v.slice(6, 8)}`;
  }
  return null;
};

type LinhaBusca = {
  trecho_id: string;
  documento_id: string;
  norma: string;
  referencia_rotulo: string;
  referencia: ReferenciaLegal;
  texto: string;
  codigos: string[];
  relevancia: number;
};

const mapLinha = (r: LinhaBusca): ResultadoBuscaTrecho => ({
  trechoId: r.trecho_id,
  documentoId: r.documento_id,
  norma: r.norma,
  referenciaRotulo: r.referencia_rotulo,
  referencia: r.referencia,
  texto: r.texto,
  codigos: r.codigos,
  relevancia: Number(r.relevancia),
});

export const buscarTrechosLegais = async (
  sql: postgres.Sql,
  { consulta, limite = 20 }: ParametrosBuscaCorpus,
): Promise<ResultadoBuscaTrecho[]> => {
  const q = normalizarConsulta(consulta);
  if (!q) return [];

  const codigo = codigoParaFiltro(q);
  if (codigo) {
    const linhas = await sql<LinhaBusca[]>`
      SELECT
        t.id AS trecho_id,
        t.documento_id,
        d.norma,
        t.referencia_rotulo,
        t.referencia,
        t.texto,
        t.codigos,
        1.0::float8 AS relevancia
      FROM corpus.trecho t
      JOIN corpus.documento d ON d.id = t.documento_id
      WHERE ${codigo} = ANY(t.codigos)
      ORDER BY t.documento_id, t.ordem
      LIMIT ${limite}
    `;
    return linhas.map(mapLinha);
  }

  const linhas = await sql<LinhaBusca[]>`
    SELECT
      t.id AS trecho_id,
      t.documento_id,
      d.norma,
      t.referencia_rotulo,
      t.referencia,
      t.texto,
      t.codigos,
      ts_rank(t.tsvector, query)::float8 AS relevancia
    FROM corpus.trecho t
    JOIN corpus.documento d ON d.id = t.documento_id,
      plainto_tsquery('portuguese', ${q}) query
    WHERE t.tsvector @@ query
    ORDER BY relevancia DESC, t.documento_id, t.ordem
    LIMIT ${limite}
  `;

  return linhas.map(mapLinha);
};

// Caput de um artigo da norma, para citar a fundamentação da tabela (ex.: "Art. 125") com o texto da lei.
// Espaços e quebras de linha do texto oficial são normalizados; "art. 125º" vira "art. 125" (º só até o 9).
export const trechoDoArtigo = async (
  sql: postgres.Sql,
  norma: string,
  artigo: number,
): Promise<{ referencia: string; texto: string } | null> => {
  const [linha] = await sql<{ referencia_rotulo: string; texto: string }[]>`
    select t.referencia_rotulo, t.texto
    from corpus.trecho t
    where t.referencia ->> 'norma' = ${norma}
      and (t.referencia ->> 'artigo')::int = ${artigo}
      and t.referencia -> 'paragrafo' is null
    order by t.ordem
    limit 1`;
  if (!linha) return null;
  return {
    referencia: linha.referencia_rotulo.replace(/art\. (\d{2,})º/, "art. $1"),
    texto: linha.texto
      .replace(/\s+/g, " ")
      .replace(/ ([,.;:])/g, "$1")
      .trim(),
  };
};
