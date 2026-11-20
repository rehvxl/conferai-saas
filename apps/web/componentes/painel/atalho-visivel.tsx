import type { ReactNode } from "react";
import { Tecla } from "../ui/tecla";

// A dica de atalho dentro de botões e de instruções some abaixo de `sm`: no celular não há teclado e
// ela só ocupa a linha. O atalho continua em `aria-keyshortcuts` e na lista de atalhos (`?`).
export const TeclaDeTela = ({ children }: { children: ReactNode }) => (
  <Tecla className="max-sm:hidden">{children}</Tecla>
);
