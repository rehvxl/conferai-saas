import { ErroDaApi } from "./api";

// Resultado de uma ação do servidor que escreve na API: o erro esperado da API vira mensagem para a tela
// (a primeira de campo inválido, se houver); qualquer outro segue como erro inesperado.
export type ResultadoDaAcao<T = object> =
  | ({ ok: true } & T)
  | { ok: false; erro: string; codigo?: string };

export const falha = (erro: unknown): { ok: false; erro: string; codigo?: string } => {
  if (erro instanceof ErroDaApi) {
    return {
      ok: false,
      erro:
        erro.campos[0]?.mensagem ||
        erro.titulo ||
        "Não foi possível falar com o servidor. Nada foi alterado.",
      codigo: erro.codigo,
    };
  }
  throw erro;
};
