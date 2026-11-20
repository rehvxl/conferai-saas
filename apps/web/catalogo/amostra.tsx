import type { ReactNode } from "react";

// Grade de estados do catálogo: cada amostra com seu nome, para a história dizer o que mostra.
export const Estados = ({
  children,
  colunas = "16rem",
}: {
  children: ReactNode;
  colunas?: string;
}) => (
  <div
    className="grid gap-6"
    style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${colunas}), 1fr))` }}
  >
    {children}
  </div>
);

export const Amostra = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col items-start gap-2">
    <p className="texto-legenda text-grafite">{titulo}</p>
    {children}
  </div>
);

export const Nota = ({ children }: { children: ReactNode }) => (
  <p className="texto-corpo max-w-xl text-grafite">{children}</p>
);
