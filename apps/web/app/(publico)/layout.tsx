import type { ReactNode } from "react";

// Páginas públicas em modo Persuade usam a densidade "confortável" (DESIGN.md, Páginas públicas); o
// painel e o acesso seguem os 36 px padrão. Fica num contêiner, e não no `body`, para os portais do
// painel (diálogos, menus) herdarem a densidade padrão.
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return <div data-densidade="confortavel">{children}</div>;
}
