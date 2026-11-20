import { access, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Limite conservador (~4500 tokens) para o hook de commit do repositório. */
export const tamanhoMaximoParteTexto = 18_000;

export const gravarTextoVersionado = async (
  pastaDocumento: string,
  texto: string,
): Promise<string[]> => {
  await rm(pastaDocumento, { recursive: true, force: true });
  await mkdir(pastaDocumento, { recursive: true });

  if (Buffer.byteLength(texto, "utf8") <= tamanhoMaximoParteTexto) {
    const rel = join(pastaDocumento, "parte-001.txt");
    await writeFile(rel, texto, "utf8");
    return [caminhoRelativoDesdeDados(rel)];
  }

  const partes: string[] = [];
  let buffer = "";
  const linhas = texto.split("\n");

  const flush = async (indice: number) => {
    if (!buffer) return;
    const nome = `parte-${String(indice).padStart(3, "0")}.txt`;
    const abs = join(pastaDocumento, nome);
    await writeFile(abs, buffer, "utf8");
    partes.push(caminhoRelativoDesdeDados(abs));
    buffer = "";
  };

  let indice = 1;
  for (const linha of linhas) {
    if (Buffer.byteLength(linha, "utf8") > tamanhoMaximoParteTexto) {
      if (buffer) {
        await flush(indice++);
      }
      for (let offset = 0; offset < linha.length; ) {
        let fim = linha.length;
        while (
          fim > offset &&
          Buffer.byteLength(linha.slice(offset, fim), "utf8") > tamanhoMaximoParteTexto
        ) {
          fim--;
        }
        if (fim === offset) fim = Math.min(offset + 1, linha.length);
        buffer = linha.slice(offset, fim);
        await flush(indice++);
        offset = fim;
      }
      continue;
    }

    const candidato = buffer ? `${buffer}\n${linha}` : linha;
    if (Buffer.byteLength(candidato, "utf8") > tamanhoMaximoParteTexto && buffer) {
      await flush(indice++);
    }
    buffer = buffer ? `${buffer}\n${linha}` : linha;
  }
  await flush(indice);

  return partes;
};

const caminhoRelativoDesdeDados = (absoluto: string): string => {
  const marcador = `${absoluto.includes("/") ? "/" : "\\"}dados${absoluto.includes("/") ? "/" : "\\"}`;
  const idx = absoluto.indexOf(marcador);
  if (idx < 0) throw new Error(`Caminho fora de dados/: ${absoluto}`);
  return absoluto.slice(idx + marcador.length);
};

export const lerTextoVersionado = async (
  diretorioDados: string,
  arquivosTexto: string[],
): Promise<string> => {
  const partes: string[] = [];
  for (const rel of arquivosTexto.toSorted()) {
    partes.push(await readTexto(diretorioDados, rel));
  }
  return partes.join("\n");
};

const readTexto = async (diretorioDados: string, rel: string): Promise<string> =>
  readFile(join(diretorioDados, rel), "utf8");

/** Compatibilidade com manifesto antigo de arquivo único. */
export const resolverArquivosTexto = async (
  diretorioDados: string,
  docId: string,
  arquivos: string[],
): Promise<string[]> => {
  if (arquivos.length > 0) return arquivos;
  const legado = `textos/${docId}.txt`;
  try {
    await access(join(diretorioDados, legado));
    return [legado];
  } catch {
    const pasta = join(diretorioDados, "textos", docId);
    const nomes = (await readdir(pasta)).filter((n) => n.endsWith(".txt")).toSorted();
    return nomes.map((n) => `textos/${docId}/${n}`);
  }
};
