import type { ReactNode } from "react";
import { cn } from "./cn";

// Atalho à mostra (direção C): toda função de teclado também aparece no texto do controle.
export const Tecla = ({ children, className }: { children: ReactNode; className?: string }) => (
  <kbd
    className={cn(
      "texto-codigo rounded-sm border border-borda bg-painel px-1 text-grafite",
      className,
    )}
  >
    {children}
  </kbd>
);
