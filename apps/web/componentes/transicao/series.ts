import { formatarMoeda } from "../../dominio/formatar";
import { anoDe, somaDeTextos } from "../../dominio/projecao";
import type { Transicao } from "../../dominio/tipos";
import type { SerieDeLinha, SerieEmpilhada } from "../ui/grafico";

export const anosDe = (t: Transicao) => t.anos.map((a) => String(a.ano));

// Barras empilhadas da transição: tributos atuais que restam (só com carga atual informada), CBS e IBS,
// e a linha tracejada do "antes".
export const barrasDaTransicao = (t: Transicao) => {
  const series: SerieEmpilhada[] = [
    ...(t.cargaAtual
      ? [
          {
            id: "atuais",
            rotulo: "Tributos atuais que restam",
            valores: t.anos.map((a) => somaDeTextos(a.federais, a.subnacionais)),
            textura: "pontos" as const,
          },
        ]
      : []),
    { id: "cbs", rotulo: "CBS", valores: t.anos.map((a) => a.cbs), textura: "solido" },
    { id: "ibs", rotulo: "IBS", valores: t.anos.map((a) => a.ibs), textura: "hachura" },
  ];
  return {
    categorias: anosDe(t),
    series,
    referencia: t.antes ? { rotulo: "Carga atual, o antes", valor: t.antes } : undefined,
  };
};

export const descricaoDaTransicao = (t: Transicao) => {
  const p = anoDe(t, 2026);
  const u = anoDe(t, 2033);
  return `A carga total vai de ${formatarMoeda(p.total)} em 2026 a ${formatarMoeda(u.total)} em 2033${
    t.antes ? `; a carga atual informada é ${formatarMoeda(t.antes)}` : ""
  }.`;
};

const tracos = ["solido", "tracejado", "pontilhado"] as const;
const marcadores = ["circulo", "quadrado", "triangulo"] as const;

// Uma linha por Cenário: a carga total de cada ano. No máximo três (a legenda distingue três formas).
export const linhasDosCenarios = (itens: { id: string; rotulo: string; transicao: Transicao }[]) =>
  itens.slice(0, 3).map(
    (c, i): SerieDeLinha => ({
      id: c.id,
      rotulo: c.rotulo,
      valores: c.transicao.anos.map((a) => a.total),
      traco: tracos[i] as SerieDeLinha["traco"],
      marcador: marcadores[i] as SerieDeLinha["marcador"],
    }),
  );
