import type { Data } from "../tabelas.ts";
import {
  classificacaoAdmitidaNoDocumento,
  classificacaoNaoImplementada,
  classificacoesVigentes,
  tipoReceitaBruta,
} from "./consultas.ts";
import type { TabelasSimples, TipoReceitaBruta, VocabularioRegime } from "./tabelas.ts";

/** Classificação tributária (grupo da CBS) vigente na data, com o efeito dela na receita bruta do Simples. */
export interface ClassificacaoConsultada {
  codigo: string;
  tpRBSN: number | null;
  /** Efeito do tpRBSN (linha do vocabulário do documento, se houver; senão a padrão). `null` sem parametrização. */
  tipoReceitaBruta: TipoReceitaBruta | null;
  /** O tratamento da classificação ainda não foi implementado na Calculadora (o cálculo a recusa com VSN-027). */
  naoImplementada: boolean;
  /** Só com `tpDoc`: a classificação é admissível no documento. */
  admissivelNoDocumento?: boolean;
}

/**
 * Consulta de classificação tributária por data, como o cálculo a resolve (`ClassificacaoTributariaSimplesRepository`):
 * `undefined` quando o código não existe ou não está vigente na data.
 */
export function consultarClassificacao(
  codigo: string,
  data: Data,
  opcoes: { tpDoc?: number; vocabulario?: VocabularioRegime },
  t: TabelasSimples,
): ClassificacaoConsultada | undefined {
  const c = classificacoesVigentes(t, codigo, data)[0];
  if (!c) return undefined;
  const consulta: ClassificacaoConsultada = {
    codigo: c.codigo,
    tpRBSN: c.tpRBSN,
    tipoReceitaBruta:
      (c.tpRBSN === null
        ? undefined
        : tipoReceitaBruta(t, c.tpRBSN, opcoes.vocabulario ?? null, data)) ?? null,
    naoImplementada: classificacaoNaoImplementada(t, codigo, data),
  };
  if (opcoes.tpDoc !== undefined) {
    consulta.admissivelNoDocumento = classificacaoAdmitidaNoDocumento(
      t,
      codigo,
      opcoes.tpDoc,
      data,
    );
  }
  return consulta;
}
