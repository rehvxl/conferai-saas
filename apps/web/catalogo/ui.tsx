import { type Cores, razao } from "@conferai/ui-tokens";
import type { ReactNode } from "react";

// Mostra a razão truncada em uma casa: 4,49 nunca aparece como 4,5.
export const formatarRazao = (r: number) =>
  `${(Math.floor(r * 10) / 10).toFixed(1).replace(".", ",")}:1`;

export const valorDe = (c: Cores, caminho: string): string =>
  caminho.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], c) as string;

export const nomeVar = (caminho: string) =>
  `--cor-${caminho.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`).replaceAll(".", "-")}`;

export const Pagina = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <main className="mx-auto flex max-w-6xl flex-col gap-16 bg-papel p-6 text-tinta">
    <h1 className="texto-titulo-pagina">{titulo}</h1>
    {children}
  </main>
);

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

// Mesma tabela para todos: cabeçalho em rótulo, números e códigos em mono à direita.
export const Tabela = ({ colunas, linhas }: { colunas: string[]; linhas: ReactNode[][] }) => (
  // Região rolável focável por teclado (axe: scrollable-region-focusable).
  // biome-ignore lint/a11y/useSemanticElements: <section> sem nome acessível não é região
  // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa de foco para rolar por teclado
  <div className="overflow-x-auto" role="region" aria-label="Tabela" tabIndex={0}>
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-borda">
          {colunas.map((c) => (
            <th key={c} className="texto-rotulo px-3 py-2 text-grafite" scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: linhas estáticas do catálogo
          <tr key={i} className="texto-tabela border-b border-divisor">
            {l.map((celula, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: células estáticas do catálogo
              <td key={j} className="px-3 py-1.5 align-middle">
                {celula}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const Num = ({ children }: { children: ReactNode }) => (
  <span className="texto-numero block text-right">{children}</span>
);

export const Cod = ({ children }: { children: ReactNode }) => (
  <code className="texto-codigo">{children}</code>
);

export { razao };

// Silhuetas distintas por estado, para o estado nunca depender só de cor (PRODUCT.md, princípio 2).
// A moldura quadrada fica com a marca; nenhum estado a usa.
const formas = {
  sugerida: (
    <circle
      cx="8"
      cy="8"
      r="6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray="3 2"
    />
  ),
  aRevisar: (
    <path
      d="M8 2 15 14H1Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  ),
  confirmada: (
    <>
      <circle cx="8" cy="8" r="6.25" fill="currentColor" />
      <path d="m5 8.2 2 2 4-4.4" fill="none" stroke="var(--cor-papel)" strokeWidth="1.6" />
    </>
  ),
  divergente: (
    <>
      <path
        d="M8 1 15 8 8 15 1 8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M5.5 6.5h5M5.5 9.5h5" stroke="currentColor" strokeWidth="1.4" />
    </>
  ),
} as const;

export type NomeEstado = keyof typeof formas;

export const rotulosEstado: Record<NomeEstado, string> = {
  sugerida: "Sugerida",
  aRevisar: "A revisar",
  confirmada: "Confirmada",
  divergente: "Divergente",
};

const corClasse: Record<NomeEstado, string> = {
  sugerida: "bg-estado-sugerida-fundo text-estado-sugerida-texto",
  aRevisar: "bg-estado-a-revisar-fundo text-estado-a-revisar-texto",
  confirmada: "bg-estado-confirmada-fundo text-estado-confirmada-texto",
  divergente: "bg-estado-divergente-fundo text-estado-divergente-texto",
};

export const Selo = ({ estado }: { estado: NomeEstado }) => (
  <span
    className={`texto-rotulo inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 ${corClasse[estado]}`}
  >
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      {formas[estado]}
    </svg>
    {rotulosEstado[estado]}
  </span>
);
