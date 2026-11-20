import { execFile } from "node:child_process";
import { createWriteStream, globSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import type { DadosConsulta } from "@conferai/motor/oraculo/extracao";
import { extrairDadosConsulta } from "@conferai/motor/oraculo/extracao";
import { ZodError, z } from "zod";
import { extrairRetrato, type RetratoMotor } from "./retrato.ts";

export const esquemaVersaoReceita = z.object({
  versaoApp: z.string().min(1),
  versaoDb: z.string().min(1),
  dataVersaoDb: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descricaoVersaoDb: z.string().optional(),
  descricaoVersaoApp: z.string().optional(),
  ambiente: z.string().optional(),
});

export type VersaoReceita = z.infer<typeof esquemaVersaoReceita>;

const esquemaUrlDownload = z.object({
  downloadUrl: z.string().url(),
});

export type OrigemVersaoReceita = { tagOrigem: string; commitOrigem: string };

export type DadosVersaoReceita = {
  versao: VersaoReceita;
  consulta: DadosConsulta;
  retratoMotor: RetratoMotor;
  origem: OrigemVersaoReceita;
};

export type PortaReceita = {
  obterVersao: () => Promise<VersaoReceita>;
  obterDadosNovaVersao: (versao: VersaoReceita) => Promise<DadosVersaoReceita>;
};

export const origemAPartirVersaoApp = (versaoApp: string): OrigemVersaoReceita => {
  const partes = versaoApp.split("-");
  if (partes.length < 2) {
    throw new Error("versaoApp da Receita em formato inesperado");
  }
  const commitOrigem = partes.at(-1) ?? "";
  const tagOrigem = partes.slice(0, -1).join("-");
  if (!tagOrigem || !commitOrigem) throw new Error("versaoApp da Receita em formato inesperado");
  return { tagOrigem, commitOrigem };
};

const execFileAsync = promisify(execFile);

const localizarBancoCalculadora = async (raiz: string) => {
  const candidatos = globSync("**/*calculadora*.db", { cwd: raiz });
  const preferido =
    candidatos.find((c) => c.includes("calculadora-pro.db")) ??
    candidatos.find((c) => c.endsWith(".db"));
  if (!preferido) throw new Error("banco da calculadora não encontrado no pacote");
  return resolve(raiz, preferido);
};

const extrairPacoteCalculadora = async (caminhoArquivo: string) => {
  const pasta = await mkdtemp(join(tmpdir(), "conferai-rtc-"));
  const nome = basename(caminhoArquivo);
  if (nome.endsWith(".zip")) {
    await execFileAsync("unzip", ["-q", caminhoArquivo, "-d", pasta]);
    return { pasta, caminhoDb: await localizarBancoCalculadora(pasta) };
  }
  if (nome.endsWith(".db")) {
    return { pasta, caminhoDb: caminhoArquivo };
  }
  throw new Error("pacote da calculadora em formato não suportado");
};

export const criarPortaReceitaHttp = (baseUrl: string): PortaReceita => {
  const base = baseUrl.replace(/\/$/, "");
  const urlCalculadora = `${base}/api/calculadora`;

  return {
    async obterVersao() {
      const resposta = await fetch(`${urlCalculadora}/dados-abertos/versao`);
      if (!resposta.ok) {
        throw new Error(`falha ao consultar versão da Receita (HTTP ${resposta.status})`);
      }
      const json: unknown = await resposta.json();
      try {
        return esquemaVersaoReceita.parse(json);
      } catch (erro) {
        if (erro instanceof ZodError) {
          throw new Error(`formato inesperado na versão da Receita: ${erro.message}`);
        }
        throw erro;
      }
    },

    async obterDadosNovaVersao(versao) {
      const versaoValidada = esquemaVersaoReceita.parse(versao);
      const respostaUrl = await fetch(`${urlCalculadora}/download/url?platform=default`);
      if (!respostaUrl.ok) {
        throw new Error(`falha ao obter URL do pacote da Receita (HTTP ${respostaUrl.status})`);
      }
      const urlPacote = esquemaUrlDownload.parse(await respostaUrl.json()).downloadUrl;

      const pastaTemp = await mkdtemp(join(tmpdir(), "conferai-rtc-zip-"));
      const caminhoZip = join(pastaTemp, "calculadora.zip");
      try {
        const download = await fetch(urlPacote);
        if (!download.ok || !download.body) {
          throw new Error(`falha ao baixar pacote da Receita (HTTP ${download.status})`);
        }
        await pipeline(download.body, createWriteStream(caminhoZip));

        const { pasta, caminhoDb } = await extrairPacoteCalculadora(caminhoZip);
        try {
          const consultaBase = extrairDadosConsulta(caminhoDb);
          if (consultaBase.versaoBanco !== versaoValidada.versaoDb) {
            throw new Error("versão do pacote diverge da versão publicada na Receita");
          }
          const consulta: DadosConsulta = {
            ncms: consultaBase.ncms,
            nbs: consultaBase.nbs,
            situacoesTributarias: consultaBase.situacoesTributarias,
            classificacoesTributarias: consultaBase.classificacoesTributarias,
            vinculosNcmClassificacao: consultaBase.vinculosNcmClassificacao,
            vinculosNbsClassificacao: consultaBase.vinculosNbsClassificacao,
          };
          return {
            versao: versaoValidada,
            consulta,
            retratoMotor: extrairRetrato(caminhoDb),
            origem: origemAPartirVersaoApp(versaoValidada.versaoApp),
          };
        } finally {
          await rm(pasta, { recursive: true, force: true }).catch(() => undefined);
        }
      } finally {
        await rm(pastaTemp, { recursive: true, force: true }).catch(() => undefined);
      }
    },
  };
};
