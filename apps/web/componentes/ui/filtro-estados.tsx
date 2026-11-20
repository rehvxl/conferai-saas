import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

export type OpcaoFiltro = {
  rotulo: string;
  contagem?: number;
  href: string;
  ativo?: boolean;
  // Ícone do estado, para a cor nunca falar sozinha.
  icone?: ReactNode;
};

// Contagem por estado como filtro (arquitetura de informação, 6.3): cada opção é um link com a
// contagem em mono; a ativa leva `aria-current` e contorno de tinta. Filtros combinam por "ou".
export const FiltroEstados = ({ rotulo, opcoes }: { rotulo: string; opcoes: OpcaoFiltro[] }) => (
  <nav aria-label={rotulo}>
    <ul className="flex flex-wrap gap-2">
      {opcoes.map((o) => (
        <li key={o.rotulo}>
          <Link
            href={o.href}
            replace
            aria-current={o.ativo ? "true" : undefined}
            className={cn(
              "texto-rotulo inline-flex h-(--controle) items-center gap-2 whitespace-nowrap rounded-sm border px-3 text-tinta no-underline transition-colors duration-100 hover:bg-realce active:bg-divisor",
              o.ativo ? "border-tinta bg-realce" : "border-borda",
            )}
          >
            {o.icone}
            {o.rotulo}
            {o.contagem !== undefined && <span className="texto-numero">{o.contagem}</span>}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
