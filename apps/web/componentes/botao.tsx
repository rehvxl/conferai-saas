import Link from "next/link";
import type { ReactNode } from "react";

// Estilos em globals.css (.botao-*): primário em tinta, um por tela; secundário em contorno; terciário
// em texto sublinhado.
export const Botao = ({
  href,
  variante = "primario",
  children,
}: {
  href: string;
  variante?: "primario" | "secundario" | "terciario";
  children: ReactNode;
}) => (
  <Link href={href} className={`botao botao-${variante}`}>
    {children}
  </Link>
);
