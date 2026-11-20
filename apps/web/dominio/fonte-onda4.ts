// Porta de dados das telas da onda 4, no mesmo formato de `fonte.ts` (assíncrona, o que a API terá).
// Hoje lê os dados ilustrativos; na integração cada função chama o cliente tipado, com a mesma
// assinatura, e `ilustrativo/onda4.ts` sai.
import {
  casosDeReferencia,
  chavesDeApi,
  consumoDaApi,
  lotes,
  validacoes,
} from "./ilustrativo/onda4";
import type { LoteDeClassificacao, ResultadoDaValidacao } from "./tipos-onda4";

export const listarChavesDeApi = async () => chavesDeApi;
export const obterConsumoDaApi = async () => consumoDaApi;
export const listarCasosDeReferencia = async () => casosDeReferencia;

export const validarXml = async (
  resultado: "conforme" | "divergente" | "invalido",
): Promise<ResultadoDaValidacao> => validacoes[resultado] as ResultadoDaValidacao;

// Lote de outra Conta ou inexistente responde `null` ("não encontrado"), como as demais telas.
export const obterLote = async (
  empresaId: string,
  id: string,
): Promise<LoteDeClassificacao | null> =>
  lotes.find((l) => l.empresaId === empresaId && l.id === id) ?? null;

export const listarLotesDaEmpresa = async (empresaId: string) =>
  lotes.filter((l) => l.empresaId === empresaId);
