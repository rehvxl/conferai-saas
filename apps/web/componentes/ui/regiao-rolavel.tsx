import type { ReactNode } from "react";
import { cn } from "./cn";

// Região rolável focável por teclado (axe: scrollable-region-focusable): sem foco, quem não usa
// mouse não consegue rolar a tabela. Nomeada, para o leitor de tela saber onde está.
export const RegiaoRolavel = ({
  rotulo,
  className,
  children,
}: {
  rotulo: string;
  className?: string;
  children: ReactNode;
}) => (
  // biome-ignore lint/a11y/useSemanticElements: <section> sem nome acessível não é região
  <div
    role="region"
    aria-label={rotulo}
    // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa de foco para rolar por teclado
    tabIndex={0}
    // `relative` prende o texto só para leitor de tela (`sr-only`, absoluto) à região: sem isso ele escapa
    // do `overflow` e estica a página na horizontal.
    className={cn("relative", className)}
  >
    {children}
  </div>
);
