import type { FormatoDaPlanilha } from "@conferai/contratos";
import { parse } from "csv-parse/sync";
import { readSheet } from "read-excel-file/node";
import { FormatoNaoSuportado, PlanilhaIlegivel } from "./erros.ts";

const ehZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b;

// CSV do Excel brasileiro costuma sair em Windows-1252: o que não é UTF-8 válido cai nele.
const textoDoCsv = (bytes: Uint8Array) => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
};

// O separador é o mais frequente no cabeçalho: `;` (padrão do Excel em português), tabulação ou vírgula.
const separadorDe = (texto: string) => {
  const cabecalho = texto.split(/\r?\n/, 1)[0] ?? "";
  const contagem = (s: string) => cabecalho.split(s).length;
  return [";", "\t", ","].reduce((melhor, s) => (contagem(s) > contagem(melhor) ? s : melhor));
};

const comoTexto = (c: unknown) =>
  c === null || c === undefined
    ? ""
    : c instanceof Date
      ? c.toISOString().slice(0, 10)
      : String(c).trim();

export const formatoDoArquivo = (nome: string): FormatoDaPlanilha => {
  const extensao = nome.toLowerCase().match(/\.(csv|xlsx)$/)?.[1];
  if (!extensao) throw new FormatoNaoSuportado();
  return extensao as FormatoDaPlanilha;
};

// Todas as linhas da planilha (a primeira é o cabeçalho), cada célula como texto. O índice da linha mais um
// é o número dela na planilha. O conteúdo do arquivo nunca vai a log: erro de leitura vira só o código.
export const lerPlanilha = async (formato: FormatoDaPlanilha, bytes: Uint8Array) => {
  if (ehZip(bytes) !== (formato === "xlsx")) throw new FormatoNaoSuportado();
  try {
    let linhas: unknown[][];
    if (formato === "xlsx") linhas = await readSheet(Buffer.from(bytes));
    else {
      const texto = textoDoCsv(bytes);
      linhas = parse(texto, {
        delimiter: separadorDe(texto),
        relax_column_count: true,
        relax_quotes: true,
      });
    }
    return linhas.map((l) => l.map(comoTexto));
  } catch {
    throw new PlanilhaIlegivel();
  }
};
