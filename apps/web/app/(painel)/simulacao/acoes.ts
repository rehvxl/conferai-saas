"use server";

import type { EntradaSimulacao } from "@conferai/contratos";
import { revalidatePath } from "next/cache";
import { api, apiIntegrada, ErroDaApi } from "../../../dominio/api";
import { versaoVigente } from "../../../dominio/fixtures";
import { obterSimulacao } from "../../../dominio/fonte";
import { paraSimulacao } from "../../../dominio/fonte-simulacao";
import { falha } from "../../../dominio/resultado-da-acao";
import { resolverVersaoEm } from "../../../dominio/tabelas";
import type { Simulacao, VersaoTabelas } from "../../../dominio/tipos";

// Escritas da Simulação (S2, S3, S4 e S5). Com `API_URL` vão à API, que decide o limite do Plano e recusa o
// que o motor não calcula; sem ela, os protótipos seguem com dados ilustrativos.
export type Operacao = { dataOperacao: string; uf: string; municipio: string };
// Uma linha do formulário. `itemId` é do catálogo; sem ele, `codigo` (NCM de 8 ou NBS de 9 dígitos) e
// `cClassTrib` vêm da digitação.
export type LinhaEnviada = {
  itemId?: string;
  descricao: string;
  codigo: string;
  cClassTrib: string;
  valor: string;
  quantidade: string;
};

// `porItem`: recusas que apontam um Item (índice na lista enviada); `erro` é a mensagem geral.
export type Recusa = {
  ok: false;
  erro: string;
  codigo?: string;
  porItem: { indice: number; mensagem: string }[];
};
export type Resposta<T = object> = ({ ok: true } & T) | Recusa;

const decimal = (t: string) => t.trim().replace(",", ".");
const soDigitos = (t: string) => t.replace(/\D/g, "");

// O motor recusa com `erros` (um por regra, com o caminho `#/itens/N/...`); um 400 de validação traz `campos`.
const indiceDoCaminho = (caminho: string) => {
  const n = /itens[./](\d+)/.exec(caminho)?.[1];
  return n === undefined ? undefined : Number(n);
};
const recusa = (erro: unknown): Recusa => {
  const base = falha(erro);
  const e = erro as ErroDaApi;
  const apontadas = [
    ...e.erros.map((x) => ({
      caminho: x.caminho,
      mensagem: `${x.codigo}, ${x.titulo}${x.detalhe ? `. ${x.detalhe}` : ""}`,
    })),
    ...e.campos,
  ].flatMap((x) => {
    const indice = indiceDoCaminho(x.caminho);
    return indice === undefined ? [] : [{ indice, mensagem: x.mensagem }];
  });
  return { ...base, porItem: apontadas };
};

const noItem = (indice: number, mensagem: string): Recusa => ({
  ok: false,
  erro: "Corrija os Itens indicados. Nada foi calculado.",
  porItem: [{ indice, mensagem }],
});

// O CST de um Item digitado é o da tabela do cClassTrib na data da operação: a pessoa informa só o cClassTrib.
const montarEntrada = async (
  op: Operacao,
  linhas: LinhaEnviada[],
): Promise<{ entrada: EntradaSimulacao } | Recusa> => {
  const csts = new Map<string, string | null>();
  await Promise.all(
    [...new Set(linhas.filter((l) => !l.itemId).map((l) => l.cClassTrib))].map(async (c) => {
      try {
        csts.set(c, (await api.cClassTribDetalhe(c, { em: op.dataOperacao })).situacaoCodigo);
      } catch (erro) {
        if (!(erro instanceof ErroDaApi) || erro.status !== 404) throw erro;
        csts.set(c, null);
      }
    }),
  );
  const itens: EntradaSimulacao["itens"] = [];
  for (const [indice, l] of linhas.entries()) {
    const valores = { valor: decimal(l.valor), quantidade: decimal(l.quantidade) || "1" };
    if (l.itemId) {
      itens.push({ itemId: l.itemId, ...valores });
      continue;
    }
    const codigo = soDigitos(l.codigo);
    if (codigo.length !== 8 && codigo.length !== 9)
      return noItem(indice, "Informe o NCM (8 dígitos) ou a NBS (9 dígitos).");
    const cst = csts.get(l.cClassTrib);
    if (!cst)
      return noItem(indice, `O cClassTrib ${l.cClassTrib} não existe nas tabelas desta data.`);
    itens.push({
      ...(l.descricao.trim() && { descricao: l.descricao.trim() }),
      ...(codigo.length === 8 ? { ncm: codigo } : { nbs: codigo }),
      cst,
      cClassTrib: l.cClassTrib,
      ...valores,
    });
  }
  return { entrada: { ...op, itens } };
};

// S2: simula e grava na Empresa atendida; consome uma Simulação do limite do mês.
export async function simularNaEmpresa(
  empresaId: string,
  op: Operacao,
  linhas: LinhaEnviada[],
): Promise<Resposta<{ id: string }>> {
  if (!apiIntegrada()) return { ok: true, id: "s_0005" };
  try {
    const montada = await montarEntrada(op, linhas);
    if ("ok" in montada) return montada;
    const s = await api.criarSimulacao(empresaId, montada.entrada);
    revalidatePath("/", "layout");
    return { ok: true, id: s.id };
  } catch (erro) {
    return recusa(erro);
  }
}

// S3 → S2: grava na Empresa atendida o resultado da avulsa que o contador viu, sem consumir de novo. Se a
// API não tem mais a avulsa (expirou ou reiniciou), simula e grava como uma Simulação nova.
export async function salvarAvulsaNaEmpresa(
  empresaId: string,
  simulacaoAvulsaId: string,
  op: Operacao,
  linhas: LinhaEnviada[],
): Promise<Resposta<{ id: string }>> {
  if (!apiIntegrada()) return { ok: true, id: "s_0005" };
  try {
    const s = await api.salvarSimulacaoAvulsa(empresaId, simulacaoAvulsaId);
    revalidatePath("/", "layout");
    return { ok: true, id: s.id };
  } catch (erro) {
    if (erro instanceof ErroDaApi && erro.status === 404)
      return simularNaEmpresa(empresaId, op, linhas);
    return recusa(erro);
  }
}

// S3: simula sem gravar (consome uma Simulação do limite do mês).
export async function simularAvulsa(
  op: Operacao,
  linhas: LinhaEnviada[],
): Promise<Resposta<{ simulacao: Simulacao }>> {
  if (!apiIntegrada()) {
    const s = await obterSimulacao(undefined, "avulsa");
    if (!s) throw new Error("Simulação avulsa de exemplo ausente");
    return { ok: true, simulacao: s };
  }
  try {
    const montada = await montarEntrada(op, linhas);
    if ("ok" in montada) return montada;
    const s = await api.simularAvulsa(montada.entrada);
    revalidatePath("/", "layout");
    return { ok: true, simulacao: paraSimulacao(s) };
  } catch (erro) {
    return recusa(erro);
  }
}

// S5: refaz com a Versão vigente. A API grava a refeita; a original continua como estava.
export async function refazerSimulacao(
  empresaId: string,
  simulacaoId: string,
): Promise<Resposta<{ id: string }>> {
  try {
    const c = await api.refazerSimulacao(empresaId, simulacaoId);
    revalidatePath("/", "layout");
    return { ok: true, id: c.refeita.id };
  } catch (erro) {
    return recusa(erro);
  }
}

// A Versão que a Simulação usará para a data escolhida (a vigente nela); `null` antes da primeira Versão.
export async function versaoDaData(dataOperacao: string): Promise<VersaoTabelas | null> {
  if (!apiIntegrada()) return versaoVigente;
  return resolverVersaoEm(dataOperacao);
}
