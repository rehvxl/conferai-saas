import type { ReactNode } from "react";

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
    className={className}
  >
    {children}
  </div>
);
