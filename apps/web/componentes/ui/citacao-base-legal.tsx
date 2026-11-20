import { cn } from "./cn";

export type BaseLegal = {
  norma: string;
  dispositivo: string;
  href: string;
};

// Link da base legal: `nota`, sempre sublinhado (DESIGN.md, Primary).
export const LinkBaseLegal = ({
  norma,
  dispositivo,
  href,
  className,
}: BaseLegal & { className?: string }) => (
  <a
    href={href}
    className={cn("texto-tabela rounded-sm text-nota underline underline-offset-2", className)}
  >
    {norma}, {dispositivo}
  </a>
);

// Citação com o trecho sempre à vista: nunca atrás de "ver mais" (princípio 1).
export const CitacaoBaseLegal = ({ trecho, ...base }: BaseLegal & { trecho: string }) => (
  <figure className="flex max-w-xl flex-col gap-1">
    <figcaption>
      <LinkBaseLegal {...base} />
    </figcaption>
    <blockquote className="texto-corpo bg-painel px-3 py-2 text-tinta">
      <p>“{trecho}”</p>
    </blockquote>
  </figure>
);
