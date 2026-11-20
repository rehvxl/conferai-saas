import type { ReactNode } from "react";

// Título de página (h1, Literata), descrição curta e as ações da tela à direita. A ação primária
// é uma só por tela (The One Ink Rule); quem monta a tela escolhe qual.
export const CabecalhoPagina = ({
  titulo,
  descricao,
  acoes,
  id,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  acoes?: ReactNode;
  id?: string;
}) => (
  <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
    <div className="flex min-w-0 flex-col gap-1">
      <h1 id={id} className="texto-titulo-pagina text-balance">
        {titulo}
      </h1>
      {descricao && <p className="texto-corpo max-w-prose text-grafite">{descricao}</p>}
    </div>
    {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
  </header>
);
