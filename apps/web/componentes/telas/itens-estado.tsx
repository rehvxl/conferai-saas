import {
  type ContagemPorEstado,
  type EstadoDoItem,
  estadoDoItem,
  type Item,
} from "../../dominio/tipos";
import { SeloEstado } from "../ui/selo-estado";

// Efeito de cada estado nas contagens, para atualizar o resumo quando o contador age na tela.
export const contribuicao = (e: EstadoDoItem | "excluido"): Partial<ContagemPorEstado> =>
  e === "excluido"
    ? {}
    : {
        todos: 1,
        semClassificacao: e === "sem-classificacao" ? 1 : 0,
        sugeridas: e === "sugerida" || e === "a-revisar" ? 1 : 0,
        aRevisar: e === "a-revisar" ? 1 : 0,
        confirmadas: e === "confirmada" ? 1 : 0,
      };
export const somar = (
  c: ContagemPorEstado,
  d: Partial<ContagemPorEstado>,
  sinal: 1 | -1,
): ContagemPorEstado => ({
  todos: c.todos + sinal * (d.todos ?? 0),
  semClassificacao: c.semClassificacao + sinal * (d.semClassificacao ?? 0),
  sugeridas: c.sugeridas + sinal * (d.sugeridas ?? 0),
  aRevisar: c.aRevisar + sinal * (d.aRevisar ?? 0),
  confirmadas: c.confirmadas + sinal * (d.confirmadas ?? 0),
  afetadosPorVersao: c.afetadosPorVersao,
});

export type Substituicao = { original: EstadoDoItem; afetado: boolean; item: Item | "excluido" };

export const SeloDoItem = ({ item }: { item: Item }) => {
  const e = estadoDoItem(item);
  if (e === "sem-classificacao")
    return (
      <span className="texto-rotulo rounded-sm border border-dashed border-borda px-2 py-0.5 text-grafite">
        Sem Classificação
      </span>
    );
  return <SeloEstado estado={e} origem={item.classificacao?.origem} />;
};
