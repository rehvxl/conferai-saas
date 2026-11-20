import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  gravarTextoVersionado,
  lerTextoVersionado,
  resolverArquivosTexto,
} from "./arquivos-texto.ts";
import { baixarFonteOficial } from "./baixar.ts";
import { fontesOficiais } from "./fontes.ts";
import { garantirIdsTrechos, trechosDeTexto } from "./segmentar.ts";
import type {
  DocumentoCorpusGravado,
  DocumentoCorpusMeta,
  FonteOficial,
  ManifestoCorpus,
  ManifestoCorpusPersistido,
  TrechoCorpusGravado,
} from "./tipos.ts";

const raizPacote = fileURLToPath(new URL("..", import.meta.url));
export const diretorioDados = join(raizPacote, "dados");
export const caminhoManifesto = join(diretorioDados, "manifest.json");

export type OpcoesIngestao = {
  fontes?: FonteOficial[];
  somenteIds?: string[];
  atualizarTexto?: boolean;
};

const metaDeFonte = (
  fonte: FonteOficial,
  capturadoEm: string,
  hashConteudo: string,
  arquivosTexto: string[],
): DocumentoCorpusMeta => ({
  id: fonte.id,
  titulo: fonte.titulo,
  tipo: fonte.tipo,
  norma: fonte.norma,
  urlFonte: fonte.url,
  capturadoEm,
  hashConteudo,
  arquivosTexto,
});

const lerTextoDocumento = async (
  meta: Pick<DocumentoCorpusMeta, "id" | "arquivosTexto">,
): Promise<string> => {
  const arquivos = await resolverArquivosTexto(diretorioDados, meta.id, meta.arquivosTexto ?? []);
  return lerTextoVersionado(diretorioDados, arquivos);
};

export const ingestirFontes = async ({
  fontes = fontesOficiais,
  somenteIds,
  atualizarTexto = true,
}: OpcoesIngestao = {}): Promise<ManifestoCorpus> => {
  const alvo = somenteIds ? fontes.filter((f) => somenteIds.includes(f.id)) : fontes;
  if (alvo.length === 0) {
    throw new Error("Nenhuma fonte selecionada para ingestão.");
  }

  await mkdir(diretorioDados, { recursive: true });
  await mkdir(join(diretorioDados, "textos"), { recursive: true });

  const documentos: DocumentoCorpusMeta[] = [];
  const trechos: ReturnType<typeof trechosDeTexto> = [];

  let manifestoAnterior: ManifestoCorpusPersistido | null = null;
  try {
    await access(caminhoManifesto);
    manifestoAnterior = JSON.parse(
      await readFile(caminhoManifesto, "utf8"),
    ) as ManifestoCorpusPersistido;
  } catch {
    manifestoAnterior = null;
  }

  if (manifestoAnterior && somenteIds?.length) {
    for (const doc of manifestoAnterior.documentos) {
      if (!somenteIds.includes(doc.id)) documentos.push(doc);
    }
  }

  for (const fonte of alvo) {
    const capturadoEm = new Date().toISOString();
    const pastaDocumento = join(diretorioDados, "textos", fonte.id);
    const legado = join(diretorioDados, "textos", `${fonte.id}.txt`);

    let hashConteudo: string;
    let textoNormalizado: string;
    let arquivosTexto: string[];

    if (atualizarTexto) {
      const baixado = await baixarFonteOficial(fonte);
      hashConteudo = baixado.hashConteudo;
      textoNormalizado = baixado.textoNormalizado;
      await rm(legado, { force: true });
      arquivosTexto = await gravarTextoVersionado(pastaDocumento, textoNormalizado);
    } else {
      try {
        await access(legado);
        textoNormalizado = await readFile(legado, "utf8");
        await rm(legado, { force: true });
      } catch {
        textoNormalizado = await lerTextoDocumento({ id: fonte.id, arquivosTexto: [] });
      }
      const linhaHash = textoNormalizado.slice(0, 16);
      hashConteudo = `offline:${linhaHash.length}:${textoNormalizado.length}`;
      arquivosTexto = await gravarTextoVersionado(pastaDocumento, textoNormalizado);
    }

    documentos.push(metaDeFonte(fonte, capturadoEm, hashConteudo, arquivosTexto));
    trechos.push(...garantirIdsTrechos(trechosDeTexto(fonte.id, fonte, textoNormalizado)));
  }

  const manifesto: ManifestoCorpusPersistido = {
    geradoEm: new Date().toISOString(),
    documentos,
  };

  await writeFile(caminhoManifesto, `${JSON.stringify(manifesto, null, 2)}\n`, "utf8");

  return montarManifestoCompleto(manifesto, trechos);
};

const mapaFontes = () => new Map(fontesOficiais.map((f) => [f.id, f]));

export const montarManifestoCompleto = async (
  persistido: ManifestoCorpusPersistido,
  trechosPrecalculados?: TrechoCorpusGravado[],
): Promise<ManifestoCorpus> => {
  const fontes = mapaFontes();
  const documentos: DocumentoCorpusGravado[] = [];
  const trechos: TrechoCorpusGravado[] = trechosPrecalculados ?? [];

  for (const meta of persistido.documentos) {
    const textoNormalizado = await lerTextoDocumento(meta);
    documentos.push({ ...meta, textoNormalizado });
    if (!trechosPrecalculados) {
      const fonte = fontes.get(meta.id);
      if (!fonte) {
        throw new Error(`Fonte desconhecida no manifesto: ${meta.id}`);
      }
      trechos.push(...garantirIdsTrechos(trechosDeTexto(meta.id, fonte, textoNormalizado)));
    }
  }

  return { ...persistido, documentos, trechos };
};

export const lerManifestoLocal = async (): Promise<ManifestoCorpus> => {
  const bruto = await readFile(caminhoManifesto, "utf8");
  const persistido = JSON.parse(bruto) as ManifestoCorpusPersistido;
  return montarManifestoCompleto(persistido);
};
