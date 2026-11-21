import { randomUUID } from "node:crypto";
import {
  CadastrarItemSchema,
  type FormatoDaPlanilha,
  type Importacao,
  LIMITES_DA_IMPORTACAO,
  type LinhasDaImportacaoQuerySchema,
  type PreviaDaPlanilha,
  type ResultadoDaImportacao,
} from "@conferai/contratos";
import { and, eq } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import type { Catalogo } from "../catalogo/index.ts";
import { EmpresaAtendidaArquivada, type EmpresasAtendidas } from "../empresas-atendidas/index.ts";
import { RequisicaoInvalida } from "../erros.ts";
import {
  ArquivoGrandeDemais,
  ImportacaoNaoEncontrada,
  PlanilhaGrandeDemais,
  PlanilhaVazia,
} from "./erros.ts";
import { formatoDoArquivo, lerPlanilha } from "./leitor.ts";
import { importacao, type LinhaGuardada } from "./schema.ts";

type Db = ReturnType<typeof drizzle>;
type Linha = typeof importacao.$inferSelect;
type Filtro = z.infer<typeof LinhasDaImportacaoQuerySchema>;
export type ColunasMapeadas = {
  colunaDescricao: number;
  colunaCodigo?: number | undefined;
  colunaUnidade?: number | undefined;
  tipoPadrao: "mercadoria" | "servico";
};

export type DependenciasImportacao = {
  db: Db;
  catalogo: Pick<Catalogo, "cadastrarEmLote">;
  empresasAtendidas: Pick<EmpresasAtendidas, "obter">;
};

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// Reconhece a coluna pelo nome do cabeçalho; só sugere, quem decide é o contador.
const achar = (colunas: string[], ...padroes: RegExp[]) => {
  for (const p of padroes) {
    const i = colunas.findIndex((c) => p.test(semAcento(c)));
    if (i >= 0) return i;
  }
  return undefined;
};

const tipoDoCodigo = (codigo: string, padrao: ColunasMapeadas["tipoPadrao"]) => {
  const digitos = codigo.replace(/[.\s-]/g, "");
  return /^\d+$/.test(digitos) && digitos.length === 9
    ? "servico"
    : /^\d+$/.test(digitos) && digitos.length === 8
      ? "mercadoria"
      : padrao;
};

// O Excel guarda o NCM como número e perde o zero à esquerda dos capítulos 01 a 09: 7 dígitos viram 8.
// A NBS não precisa: todo código começa com 1.
const completarNcm = (codigo: string) => {
  const digitos = codigo.replace(/[.\s-]/g, "");
  return /^\d{7}$/.test(digitos) ? `0${digitos}` : undefined;
};

const CELULA_MAXIMA = 1000;
const paraImportacao = (l: Linha): Importacao => ({
  id: l.id,
  empresaId: l.empresaId,
  arquivo: l.arquivo,
  formato: l.formato,
  colunas: l.colunas,
  lidas: l.lidas,
  aceitas: l.aceitas,
  rejeitadas: l.rejeitadas,
  criadaEm: l.criadoEm.toISOString(),
});

// Interface pública do módulo. Toda função recebe o `contaId` da sessão e o põe em todo `where`; a Empresa
// atendida é conferida pela interface pública de `empresasAtendidas`. O arquivo é lido na requisição e não
// é guardado: só o resultado. Nome do arquivo e conteúdo nunca vão a log.
export const criarImportacao = ({ db, catalogo, empresasAtendidas }: DependenciasImportacao) => {
  // Importar é escrever no catálogo: Empresa atendida arquivada é só leitura.
  const exigirEscrita = async (contaId: string, empresaId: string) => {
    if ((await empresasAtendidas.obter(contaId, empresaId)).arquivada)
      throw new EmpresaAtendidaArquivada();
  };

  // Valida o arquivo e devolve o cabeçalho e as linhas de dados não vazias, com o número da linha.
  const ler = async (arquivo: File) => {
    const formato: FormatoDaPlanilha = formatoDoArquivo(arquivo.name);
    if (arquivo.size > LIMITES_DA_IMPORTACAO.tamanhoMaximoBytes) throw new ArquivoGrandeDemais();
    const todas = await lerPlanilha(formato, new Uint8Array(await arquivo.arrayBuffer()));
    const dados = todas
      .slice(1)
      .map((celulas, i) => ({ numero: i + 2, celulas }))
      .filter((l) => l.celulas.some((c) => c !== ""));
    if (dados.length === 0) throw new PlanilhaVazia();
    if (dados.length > LIMITES_DA_IMPORTACAO.linhasMaximas) throw new PlanilhaGrandeDemais();
    const largura = Math.max(todas[0]?.length ?? 0, ...dados.map((l) => l.celulas.length));
    const colunas = Array.from({ length: largura }, (_, i) => todas[0]?.[i] || `Coluna ${i + 1}`);
    return { formato, colunas, dados };
  };

  const previa = async (
    contaId: string,
    empresaId: string,
    arquivo: File,
  ): Promise<PreviaDaPlanilha> => {
    await exigirEscrita(contaId, empresaId);
    const { formato, colunas, dados } = await ler(arquivo);
    return {
      formato,
      colunas,
      linhas: dados.length,
      previa: dados.slice(0, LIMITES_DA_IMPORTACAO.linhasDaPrevia).map((l) => l.celulas),
      sugestao: {
        colunaDescricao: achar(colunas, /descri/, /produto|mercadoria|servico|nome/),
        colunaCodigo: achar(colunas, /ncm|nbs/),
        colunaUnidade: achar(colunas, /^(un|und|unid\w*)$/),
      },
    };
  };

  const importar = async (
    contaId: string,
    empresaId: string,
    arquivo: File,
    mapa: ColunasMapeadas,
  ): Promise<Importacao> => {
    await exigirEscrita(contaId, empresaId);
    const { formato, colunas, dados } = await ler(arquivo);
    const campos = (
      [
        ["colunaDescricao", mapa.colunaDescricao],
        ["colunaCodigo", mapa.colunaCodigo],
        ["colunaUnidade", mapa.colunaUnidade],
      ] as const
    )
      .filter(([, i]) => i !== undefined && i >= colunas.length)
      .map(([caminho]) => ({ caminho, mensagem: "A planilha não tem essa coluna" }));
    if (campos.length > 0) throw new RequisicaoInvalida(campos);

    const celula = (celulas: string[], i: number | undefined) =>
      i === undefined ? "" : (celulas[i] ?? "");
    const guardadas: LinhaGuardada[] = [];
    const validos: {
      posicao: number;
      numero: number;
      dados: z.infer<typeof CadastrarItemSchema>;
    }[] = [];
    for (const { numero, celulas } of dados) {
      const original = celula(celulas, mapa.colunaCodigo);
      const completado = completarNcm(original);
      const codigo = completado ?? original;
      const lida = CadastrarItemSchema.safeParse({
        descricao: celula(celulas, mapa.colunaDescricao),
        tipo: tipoDoCodigo(codigo, mapa.tipoPadrao),
        codigo: codigo || null,
        // Sem coluna de unidade, UN; com coluna, a célula vazia é recusada.
        unidade: mapa.colunaUnidade === undefined ? "UN" : celula(celulas, mapa.colunaUnidade),
      });
      const guardada = (
        situacao: LinhaGuardada["situacao"],
        motivo: string | null,
      ): LinhaGuardada => ({
        linha: numero,
        situacao,
        motivo,
        celulas: celulas.map((c) => c.slice(0, CELULA_MAXIMA)),
      });
      if (!lida.success)
        guardadas.push(guardada("rejeitada", lida.error.issues[0]?.message ?? "Linha inválida"));
      else {
        validos.push({ posicao: guardadas.length, numero, dados: lida.data });
        // Na linha aceita, o motivo é o aviso de que o código foi completado.
        const aviso = completado ? `NCM completado com zero à esquerda: ${completado}.` : null;
        guardadas.push(guardada("aceita", aviso));
      }
    }

    const resultados = await catalogo.cadastrarEmLote(
      contaId,
      empresaId,
      validos.map((v) => v.dados),
    );
    resultados.forEach((r, i) => {
      if (r.criado) return;
      const v = validos[i] as (typeof validos)[number];
      const repetida = r.repeteIndice === undefined ? undefined : validos[r.repeteIndice];
      guardadas[v.posicao] = {
        ...(guardadas[v.posicao] as LinhaGuardada),
        situacao: "rejeitada",
        motivo: repetida
          ? `Repete a linha ${repetida.numero} da planilha (mesma descrição e mesmo NCM ou NBS).`
          : "Já existe no catálogo, com a mesma descrição e o mesmo NCM ou NBS.",
      };
    });

    const aceitas = guardadas.filter((l) => l.situacao === "aceita").length;
    // Se a gravação do resultado falhar, os Itens já estão no catálogo; importar de novo é seguro, porque
    // os repetidos são recusados como duplicados.
    const [linha] = await db
      .insert(importacao)
      .values({
        id: randomUUID(),
        contaId,
        empresaId,
        arquivo: arquivo.name.slice(0, 255),
        formato,
        colunas,
        lidas: guardadas.length,
        aceitas,
        rejeitadas: guardadas.length - aceitas,
        linhas: guardadas,
      })
      .returning();
    return paraImportacao(linha as Linha);
  };

  const buscar = async (contaId: string, empresaId: string, id: string) => {
    await empresasAtendidas.obter(contaId, empresaId);
    const [linha] = await db
      .select()
      .from(importacao)
      .where(
        and(
          eq(importacao.contaId, contaId),
          eq(importacao.empresaId, empresaId),
          eq(importacao.id, id),
        ),
      );
    if (!linha) throw new ImportacaoNaoEncontrada();
    return linha;
  };

  const obter = async (
    contaId: string,
    empresaId: string,
    id: string,
    f: Filtro,
  ): Promise<ResultadoDaImportacao> => {
    const linha = await buscar(contaId, empresaId, id);
    const situacao = f.situacao === "aceitas" ? "aceita" : f.situacao ? "rejeitada" : undefined;
    const filtradas = linha.linhas.filter((l) => !situacao || l.situacao === situacao);
    return {
      ...paraImportacao(linha),
      linhas: filtradas.slice((f.pagina - 1) * f.tamanhoPagina, f.pagina * f.tamanhoPagina),
      paginacao: {
        pagina: f.pagina,
        tamanhoPagina: f.tamanhoPagina,
        totalItens: filtradas.length,
        totalPaginas: Math.ceil(filtradas.length / f.tamanhoPagina),
      },
    };
  };

  // CSV das linhas rejeitadas, com as colunas originais, para o contador corrigir a planilha e importar de
  // novo. `;` e BOM para o Excel em português abrir direto; célula que começa com fórmula ganha apóstrofo.
  const rejeitadasEmCsv = async (contaId: string, empresaId: string, id: string) => {
    const linha = await buscar(contaId, empresaId, id);
    const celula = (t: string) => {
      const seguro = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
      return /[;"\n\r]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
    };
    const linhas = [
      ["Linha", "Motivo", ...linha.colunas],
      ...linha.linhas
        .filter((l) => l.situacao === "rejeitada")
        .map((l) => [String(l.linha), l.motivo ?? "", ...l.celulas]),
    ];
    return `﻿${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`;
  };

  return { previa, importar, obter, rejeitadasEmCsv };
};

export type ImportacaoDeItens = ReturnType<typeof criarImportacao>;
