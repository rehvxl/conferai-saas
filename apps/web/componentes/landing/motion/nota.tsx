"use client";

import { useId, useState } from "react";
import { ART_125, VERSAO } from "./dados";

// Base legal que abre a nota de rodapé com o trecho da lei: no hover, no foco do teclado e no toque. É a
// promessa do produto ("mostra de onde veio") como gesto. Esc fecha.
export const BaseLegal = () => {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onMouseEnter={() => setAberta(true)}
        onMouseLeave={() => setAberta(false)}
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta((a) => !a)}
        onFocus={() => setAberta(true)}
        onBlur={() => setAberta(false)}
        onKeyDown={(e) => e.key === "Escape" && setAberta(false)}
        className="m-base-legal text-nota underline decoration-1 underline-offset-2"
      >
        {ART_125.rotulo}
      </button>
      <span
        id={id}
        role="note"
        data-aberta={aberta}
        className="m-nota absolute top-full left-0 z-20 mt-3 flex w-[min(22rem,80vw)] flex-col gap-2 bg-elevada p-4 text-tinta shadow-[0_6px_16px_-4px_rgb(35_30_26/0.22),0_1px_3px_rgb(35_30_26/0.14)]"
      >
        <span aria-hidden="true" className="block h-0.5 w-10 bg-tinta" />
        <span className="texto-legenda">{ART_125.texto}</span>
        <span className="texto-legenda text-grafite">
          Trecho do corpus legal do Conferai, tabelas {VERSAO.codigo}.
        </span>
      </span>
    </span>
  );
};
