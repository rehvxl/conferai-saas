import type { ReactNode } from "react";

// Atalho à mostra (direção C): toda função de teclado também aparece no texto do controle.
export const Tecla = ({ children }: { children: ReactNode }) => (
  <kbd className="texto-codigo rounded-sm border border-borda bg-painel px-1 text-grafite">
    {children}
  </kbd>
);
