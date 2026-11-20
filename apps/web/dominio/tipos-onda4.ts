// Tipos de domínio das telas da onda 4 (issue #19): chaves de API, sandbox, lote e Simples Nacional.
// Arquivo à parte dos tipos da onda 1 para as ondas 2 e 3 não colidirem; na integração viram `z.infer`
// dos contratos, como os demais (ver `docs/design/prototipos-onda1.md`, "Como ligar o backend"). Termos
// do `GLOSSARY.md`; dinheiro e alíquota em texto decimal, nunca `number`.
import type { BaseLegal, VersaoTabelas } from "./tipos";

// ---- C6 Chaves de API --------------------------------------------------------------------------

export type AmbienteDaChave = "sandbox" | "producao";

export type ChaveDeApi = {
  id: string;
  nome: string;
  ambiente: AmbienteDaChave;
  // Só o começo da chave: a chave inteira aparece uma vez, ao criar, e depois não existe mais.
  prefixo: string;
  criadaEm: string;
  ultimoUso?: string;
  revogadaEm?: string;
};

export type ConsumoDaApi = {
  // Quem não tem o Plano de API vê a explicação, não some a tela (D8).
  temPlanoDeApi: boolean;
  requisicoesNoMes: { usadas: number; limite: number };
  requisicoesPorMinuto: number;
  renovaEm: string;
};

// ---- P8 Sandbox --------------------------------------------------------------------------------

export type CasoDeReferencia = {
  id: string;
  titulo: string;
  operacao: string;
  // O que a integração do desenvolvedor precisa reproduzir para a operação.
  esperado: { cClassTrib: string; cbs: string; ibs: string; is: string };
  baseLegal: BaseLegal;
  versao: VersaoTabelas;
};

export type ResultadoDaValidacao = {
  estrutura: { ok: boolean; erros: { linha: number; mensagem: string }[] };
  valores: { campo: string; esperado: string; encontrado: string }[];
  versao: VersaoTabelas;
};

// ---- L1 Lote de Classificação ------------------------------------------------------------------

export type SituacaoDoLote =
  | "em-andamento"
  | "concluido"
  | "com-falhas"
  | "interrompido-pelo-limite";

export type FalhaDoLote = { linha: number; descricao: string; motivo: string };

export type LoteDeClassificacao = {
  id: string;
  empresaId: string;
  arquivo: string;
  situacao: SituacaoDoLote;
  iniciadoEm: string;
  versao: VersaoTabelas;
  total: number;
  feitos: number;
  // Contagens do que já foi classificado; `aRevisar` é subconjunto de `sugeridos` (D5).
  sugeridos: number;
  aRevisar: number;
  porRegra: number;
  porIa: number;
  falhas: FalhaDoLote[];
  // Classificações que o lote consome do limite do Plano (suposição 10: conta por concluída).
  consumo: number;
};

// ---- T7 Simples Nacional -----------------------------------------------------------------------

export type AtividadeDoSimples = {
  cnae: string;
  atividade: string;
  anexo: string;
  cClassTrib: string;
  baseLegal: BaseLegal;
  vigenteDesde: string;
  // Operação de exemplo de R$ 1.000,00: CBS e IBS pelas alíquotas publicadas, sem o PGDAS-D.
  exemplo: { cbs: string; ibs: string };
};
