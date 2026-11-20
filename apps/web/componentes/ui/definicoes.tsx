import type { ReactNode } from "react";
import { cn } from "./cn";

export type Definicao = { rotulo: string; valor: ReactNode };

// Lista de rótulo e valor (dados cadastrais, Conta, Plano). Rótulo em `rotulo` e `grafite`, valor em
// `tabela`; códigos e datas entram em `texto-codigo` por quem monta o valor.
export const Definicoes = ({ itens, className }: { itens: Definicao[]; className?: string }) => (
  <dl
    className={cn(
      "texto-tabela grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-y-2",
      className,
    )}
  >
    {itens.map((i) => (
      <div key={i.rotulo} className="contents">
        <dt className="texto-rotulo mt-2 text-grafite first:mt-0 sm:mt-0">{i.rotulo}</dt>
        <dd className="min-w-0">{i.valor}</dd>
      </div>
    ))}
  </dl>
);
