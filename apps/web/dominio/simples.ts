// Simples Nacional (T7), lido da API real (módulo `simplesNacional`): Atividades e Classificação por data e a
// Simulação de CBS e IBS. Devolve o formato que `componentes/telas/simples-nacional.tsx` consome. A alíquota
// efetiva do PGDAS-D não é coberta: todo resultado traz o aviso da API, que a tela exibe antes de qualquer número.
import type { ClassificacaoSimples, SimulacaoSimples } from "@conferai/contratos";
import { api, ErroDaApi } from "./api";
import { deResumo } from "./tabelas";
import type { VersaoListada } from "./tipos";

export const ANEXOS = ["I", "II", "III", "IV", "V"] as const;

export type AtividadeDoSimples = {
  codigo: string;
  descricao: string;
  // "III, menos ISS, mais ICMS do I", como a Receita rotula; vazio quando a Atividade não tem anexo.
  anexo: string | null;
  sujeitaFatorR: boolean;
  // Anexo que vale sem o fator r (a linha de alíquotas da Simulação é a dele).
  anexoDaSimulacao: (typeof ANEXOS)[number] | null;
  documentos: string[];
};

type Pedido = { versaoId?: string; em?: string; data?: string };

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const anexoDe = (a: string | null) => ANEXOS.find((x) => x === a) ?? null;

// Versão pedida que não existe é ignorada e vale a vigente (5.1, regra 3); data antes da primeira Versão é
// "fora do intervalo" (`null`); qualquer outro erro sobe para a tela mostrar o estado de erro.
const comVersaoDaUrl = async <T>(p: Pedido, f: (p: Pedido) => Promise<T>): Promise<T | null> => {
  try {
    return await f(p);
  } catch (e) {
    if (!(e instanceof ErroDaApi)) throw e;
    if (e.codigo === "versao_tabelas_inexistente_para_data") return null;
    if (e.codigo === "versao_tabelas_nao_encontrada" && p.versaoId) {
      return comVersaoDaUrl({ ...p, versaoId: undefined }, f);
    }
    throw e;
  }
};

export type AtividadesConsultadas = {
  versao: VersaoListada;
  // Data de vigência consultada (`em`, ou hoje quando a URL não pede data).
  data: string;
  aviso: string;
  atividades: AtividadeDoSimples[];
  // A data pedida é anterior à primeira Versão guardada: responde a vigente, com a data pedida.
  foraDoIntervalo?: string;
};

export const consultarAtividades = async (
  f: Pedido & { q?: string; anexo?: string },
): Promise<AtividadesConsultadas> => {
  const consultar = async (p: Pedido): Promise<AtividadesConsultadas> => {
    const r = await api.atividadesSimples({ versaoId: p.versaoId, em: p.em, data: p.data });
    const q = sem((f.q ?? "").trim());
    return {
      versao: deResumo(r.versao),
      data: r.data,
      aviso: r.pgdasD.aviso,
      atividades: r.atividades
        .filter((a) => !f.anexo || a.anexoSemFatorR === f.anexo || a.anexoComFatorR === f.anexo)
        .filter((a) => !q || sem(`${a.codigo} ${a.descricao}`).includes(q))
        .map((a) => ({
          codigo: a.codigo,
          descricao: a.descricao,
          anexo: a.anexoSemFatorR === null ? null : a.rotuloAnexo,
          sujeitaFatorR: a.sujeitaFatorR,
          anexoDaSimulacao: anexoDe(a.anexoSemFatorR),
          documentos: a.tpDocsAdmissiveis,
        })),
    };
  };
  const resposta = await comVersaoDaUrl(f, consultar);
  if (resposta) return resposta;
  const vigente = await consultar({ versaoId: f.versaoId, data: f.em });
  return { ...vigente, foraDoIntervalo: f.em };
};

export type ClassificacaoConsultada = {
  classificacao: ClassificacaoSimples;
  data: string;
};

// `null`: o código não existe ou não está vigente na data (404 `classificacao_simples_nao_encontrada`).
export const consultarClassificacao = async (
  codigo: string,
  p: Pedido,
): Promise<ClassificacaoConsultada | null> => {
  try {
    const r = await api.classificacaoSimples(codigo, {
      versaoId: p.versaoId,
      data: p.data,
      tpDoc: 55,
    });
    return { classificacao: r.classificacao, data: r.data };
  } catch (e) {
    if (e instanceof ErroDaApi && e.codigo === "classificacao_simples_nao_encontrada") return null;
    throw e;
  }
};

export type EntradaDaSimulacao = {
  atividade: AtividadeDoSimples;
  classificacao: string;
  base: string;
  pCbs: string;
  pIbs: string;
};

export type ResultadoDaSimulacao =
  | { recusada: false; resultado: SimulacaoSimples }
  | {
      recusada: true;
      erros: { codigo: string; titulo: string; caminho: string; detalhe: string }[];
    };

// O usuário digita no formato brasileiro ("1.000,00" não: só a vírgula decimal); o resto é validado pela API.
const decimal = (t: string) => t.trim().replace(",", ".");

// Operação de exemplo: NF-e de um Item, Simples Nacional (CRT 1), na data consultada. A linha de alíquotas
// efetivas é a que a pessoa informa do PGDAS-D, no anexo da Atividade; o Conferai não a calcula nem a confere.
export const simular = async (
  e: EntradaDaSimulacao,
  p: { versaoId: string; data: string },
): Promise<ResultadoDaSimulacao> => {
  const par = { pCBSSN: decimal(e.pCbs), pIBSSN: decimal(e.pIbs) };
  try {
    const resultado = await api.simularSimples(
      {
        id: "exemplo",
        versao: "1",
        data: p.data,
        tpDoc: "55",
        CRT: "1",
        aliquotasEfetivas: {
          fatorR: false,
          ...(e.atividade.anexoDaSimulacao && { [`anexo${e.atividade.anexoDaSimulacao}`]: par }),
        },
        itens: [
          {
            numero: 1,
            cAtivSN: e.atividade.codigo,
            cClassTrib: e.classificacao.trim(),
            baseCalculo: decimal(e.base),
            valorImpostoSeletivo: "0.00",
          },
        ],
      },
      { versaoId: p.versaoId },
    );
    return { recusada: false, resultado };
  } catch (erro) {
    if (erro instanceof ErroDaApi && erro.codigo === "simulacao_simples_recusada") {
      return { recusada: true, erros: erro.erros };
    }
    throw erro;
  }
};
