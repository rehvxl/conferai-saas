import type { Classificacoes } from "../src/classificacao/servico.ts";
import type { CasoGabarito, ResultadoCaso } from "./tipos.ts";

export const CONTA_AVALIACAO_ID = "00000000-0000-4000-8000-000000000099";

export const avaliarCasos = async (
  classificacao: Pick<Classificacoes, "avaliarCaso">,
  casos: CasoGabarito[],
  opcoes?: { limite?: number; aoProgresso?: (feitos: number, total: number) => void },
): Promise<ResultadoCaso[]> => {
  const lista = opcoes?.limite ? casos.slice(0, opcoes.limite) : casos;
  const resultados: ResultadoCaso[] = [];

  for (let i = 0; i < lista.length; i++) {
    const caso = lista[i] as CasoGabarito;
    const inicio = performance.now();
    try {
      const saida = await classificacao.avaliarCaso(CONTA_AVALIACAO_ID, caso.entrada);
      const tempoMs = Math.round(performance.now() - inicio);
      const obtido = {
        origem: saida.origem,
        cClassTrib: saida.codigos.cClassTrib,
        cst: saida.codigos.cst,
        ncmNbs: saida.codigos.ncmNbs,
        aRevisar: saida.aRevisar != null,
        confiancaNumerica: saida.confiancaNumerica,
        custoEstimadoUsd: saida.custoEstimadoUsd,
      };
      resultados.push({
        caso,
        obtido,
        acertouCClassTrib: obtido.cClassTrib === caso.esperado.cClassTrib,
        acertouCst: obtido.cst === caso.esperado.cst,
        tempoMs,
      });
    } catch (erro) {
      resultados.push({
        caso,
        obtido: {
          origem: "ia",
          cClassTrib: "",
          cst: "",
          ncmNbs: "",
          aRevisar: false,
        },
        acertouCClassTrib: false,
        acertouCst: false,
        tempoMs: Math.round(performance.now() - inicio),
        erro: erro instanceof Error ? erro.message : String(erro),
      });
    }
    opcoes?.aoProgresso?.(i + 1, lista.length);
  }

  return resultados;
};
