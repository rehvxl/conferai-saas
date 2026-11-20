import Link from "next/link";
import { cn } from "./cn";

const classe =
  "texto-rotulo inline-flex h-(--controle) items-center rounded-sm border border-borda px-3 text-tinta no-underline hover:bg-realce active:bg-divisor";

// Página X de Y com Anterior e Próxima. A página fica na URL (substitui a entrada do histórico).
export const Paginacao = ({
  pagina,
  paginas,
  hrefDe,
}: {
  pagina: number;
  paginas: number;
  hrefDe: (pagina: number) => string;
}) => (
  <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3">
    <p className="texto-legenda text-grafite">
      Página <span className="texto-numero">{pagina}</span> de{" "}
      <span className="texto-numero">{paginas}</span>
    </p>
    <div className="flex gap-2">
      {pagina > 1 ? (
        <Link href={hrefDe(pagina - 1)} replace rel="prev" className={classe}>
          Anterior
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={cn(classe, "border-dashed text-grafite hover:bg-transparent")}
        >
          Anterior
        </span>
      )}
      {pagina < paginas ? (
        <Link href={hrefDe(pagina + 1)} replace rel="next" className={classe}>
          Próxima
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={cn(classe, "border-dashed text-grafite hover:bg-transparent")}
        >
          Próxima
        </span>
      )}
    </div>
  </nav>
);
