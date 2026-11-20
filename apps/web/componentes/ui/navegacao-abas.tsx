import Link from "next/link";
import { cn } from "./cn";
import { IconeCadeado } from "./icones";

export type ItemAba = {
  href: string;
  rotulo: string;
  contagem?: number;
  // Recurso de outro Plano: a aba aparece com a marca "Pro" e abre a explicação (D8).
  recursoPro?: boolean;
  atual?: boolean;
};

// Abas que são rotas: cada uma leva a uma URL (Empresa atendida, visões da Simulação). Mesma forma
// de `Abas`, mas com links e `aria-current="page"`. Abaixo de 60 rem a lista rola na horizontal.
export const NavegacaoAbas = ({
  rotulo,
  abas,
  className,
}: {
  rotulo: string;
  abas: ItemAba[];
  className?: string;
}) => (
  <nav aria-label={rotulo} className={className}>
    <ul className="flex gap-1 overflow-x-auto border-b border-divisor">
      {abas.map((a) => (
        <li key={a.href} className="shrink-0">
          <Link
            href={a.href}
            aria-current={a.atual ? "page" : undefined}
            className={cn(
              "texto-rotulo inline-flex h-(--controle) cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 text-grafite no-underline transition-colors duration-100 hover:bg-realce active:bg-divisor",
              "aria-[current=page]:border-tinta aria-[current=page]:text-tinta",
            )}
          >
            {a.rotulo}
            {a.contagem !== undefined && (
              <span className="texto-numero text-grafite">{a.contagem}</span>
            )}
            {a.recursoPro && (
              <span className="texto-rotulo inline-flex items-center gap-1 rounded-sm border border-borda px-1 text-grafite">
                <IconeCadeado width={12} height={12} />
                Pro
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
