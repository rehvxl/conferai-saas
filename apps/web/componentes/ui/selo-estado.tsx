import type { ComponentType, SVGProps } from "react";
import { cn } from "./cn";
import { IconeARevisar, IconeConfirmada, IconeDivergente, IconeSugerida } from "./icones";

export type EstadoClassificacao = "sugerida" | "a-revisar" | "confirmada" | "divergente";
export type Origem = "regra" | "ia";

type Visual = { rotulo: string; Icone: ComponentType<SVGProps<SVGSVGElement>>; classes: string };

// Cada estado tem ícone, rótulo e cor, nessa ordem de peso (Never-Color-Alone). Só a Confirmada
// leva moldura dupla de carimbo (filete de 1 px no selo e filete de 2 px por fora, a 2 px de vão,
// em `outline` para não crescer a linha da tabela); a Sugerida leva moldura simples tracejada.
const estados: Record<EstadoClassificacao, Visual> = {
  sugerida: {
    rotulo: "Sugerida",
    Icone: IconeSugerida,
    classes:
      "bg-estado-sugerida-fundo text-estado-sugerida-texto border-dashed border-estado-sugerida-texto",
  },
  "a-revisar": {
    rotulo: "A revisar",
    Icone: IconeARevisar,
    classes: "bg-estado-a-revisar-fundo text-estado-a-revisar-texto border-transparent",
  },
  confirmada: {
    rotulo: "Confirmada",
    Icone: IconeConfirmada,
    classes:
      "bg-estado-confirmada-fundo text-estado-confirmada-texto border-estado-confirmada-texto outline-2 outline-offset-2 outline-estado-confirmada-texto",
  },
  divergente: {
    rotulo: "Divergente",
    Icone: IconeDivergente,
    classes: "bg-estado-divergente-fundo text-estado-divergente-texto border-transparent",
  },
};

export const rotuloDoEstado = (e: EstadoClassificacao) => estados[e].rotulo;
export const rotuloDaOrigem = (o: Origem) => (o === "regra" ? "por regra" : "por IA");

export const SeloEstado = ({
  estado,
  origem,
  className,
}: {
  estado: EstadoClassificacao;
  // A origem se diz na Sugerida e na A revisar (que é uma sugerida marcada); na Confirmada ela fica no bloco
  // de rastreabilidade.
  origem?: Origem;
  className?: string;
}) => {
  const { rotulo, Icone, classes } = estados[estado];
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <span
        className={cn(
          "texto-rotulo inline-flex items-center gap-1 rounded-sm border px-2 py-0.5",
          classes,
        )}
      >
        <Icone width={14} height={14} />
        {rotulo}
      </span>
      {(estado === "sugerida" || estado === "a-revisar") && origem && (
        <span className="texto-legenda text-grafite">{rotuloDaOrigem(origem)}</span>
      )}
    </span>
  );
};
