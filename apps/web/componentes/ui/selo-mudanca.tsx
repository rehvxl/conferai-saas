import type { ComponentType, SVGProps } from "react";
import { cn } from "./cn";
import { IconeAlterado, IconeMais, IconeMenos } from "./icones";

export type Mudanca = "acrescentado" | "removido" | "alterado";

// Diff entre Versões das tabelas (T5): ícone, rótulo em texto e filete; nenhuma cor de estado,
// porque acrescentado e removido não são sugerida, confirmada nem divergente.
const mudancas: Record<
  Mudanca,
  { rotulo: string; Icone: ComponentType<SVGProps<SVGSVGElement>>; classes: string }
> = {
  acrescentado: { rotulo: "Acrescentado", Icone: IconeMais, classes: "border-solid" },
  removido: { rotulo: "Removido", Icone: IconeMenos, classes: "border-dashed" },
  alterado: { rotulo: "Alterado", Icone: IconeAlterado, classes: "border-solid" },
};

export const SeloMudanca = ({ mudanca, className }: { mudanca: Mudanca; className?: string }) => {
  const { rotulo, Icone, classes } = mudancas[mudanca];
  return (
    <span
      className={cn(
        "texto-rotulo inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-borda bg-painel px-2 py-0.5 text-tinta",
        classes,
        className,
      )}
    >
      <Icone width={14} height={14} />
      {rotulo}
    </span>
  );
};
