import type { ComponentType, SVGProps } from "react";
import { cn } from "./cn";
import { IconeARevisar, IconeDivergente, IconeInfo } from "./icones";

export type GravidadeDaDivergencia = "alta" | "media" | "baixa";

type Visual = { rotulo: string; Icone: ComponentType<SVGProps<SVGSVGElement>>; classes: string };

// Gravidade de uma divergência da Auditoria: ícone, rótulo e cor, nessa ordem de peso (Never-Color-Alone).
// O peso visual cai com a gravidade: a alta usa o magenta de divergência, a média o âmbar de "a revisar" e
// a baixa só o contorno, para a lista de divergências se ler do mais grave para o menos grave.
const gravidades: Record<GravidadeDaDivergencia, Visual> = {
  alta: {
    rotulo: "Alta",
    Icone: IconeDivergente,
    classes: "bg-estado-divergente-fundo text-estado-divergente-texto border-transparent",
  },
  media: {
    rotulo: "Média",
    Icone: IconeARevisar,
    classes: "bg-estado-a-revisar-fundo text-estado-a-revisar-texto border-transparent",
  },
  baixa: {
    rotulo: "Baixa",
    Icone: IconeInfo,
    classes: "bg-transparent text-tinta border-borda",
  },
};

export const SeloGravidade = ({
  gravidade,
  className,
}: {
  gravidade: GravidadeDaDivergencia;
  className?: string;
}) => {
  const { rotulo, Icone, classes } = gravidades[gravidade];
  return (
    <span
      className={cn(
        // `relative`: o texto só para leitor de tela é absoluto e, sem isso, escapa da região rolável e alarga a página.
        "texto-rotulo relative inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-0.5",
        classes,
        className,
      )}
    >
      <Icone width={14} height={14} />
      <span className="sr-only">Gravidade </span>
      {rotulo}
    </span>
  );
};
