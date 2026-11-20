import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { CampoTexto, Checkbox } from "./campo";
import { cn } from "./cn";
import { IconeOrdem } from "./icones";
import { RegiaoRolavel } from "./regiao-rolavel";
import { Tecla } from "./tecla";

export type Coluna<T> = {
  id: string;
  titulo: string;
  // Número e código fiscal em mono tabular, à direita (The Tabular Rule).
  tipo?: "texto" | "numero" | "codigo";
  ordenavel?: boolean;
  celula: (linha: T) => ReactNode;
};

export type Ordenacao = { coluna: string; sentido: "asc" | "desc" } | null;

export const proximaOrdenacao = (atual: Ordenacao, coluna: string): Ordenacao =>
  atual?.coluna === coluna && atual.sentido === "asc"
    ? { coluna, sentido: "desc" }
    : { coluna, sentido: "asc" };

const alinhamento = (c: { tipo?: string }) =>
  c.tipo === "numero"
    ? "texto-numero text-right"
    : c.tipo === "codigo"
      ? "texto-codigo text-right"
      : "texto-tabela text-left";

const ehCampo = (alvo: EventTarget) =>
  alvo instanceof HTMLElement && alvo.matches("input, textarea, select, [contenteditable]");

// Atalho `/` foca a busca da tela (arquitetura de informação, 4.3). Atalho de uma tecla: só vale
// fora de campo de texto e `atalhos={false}` o desliga (WCAG 2.1.4).
export const CampoBuscaTabela = ({
  value,
  onChange,
  atalhos = true,
}: {
  value: string;
  onChange: (v: string) => void;
  atalhos?: boolean;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!atalhos) return;
    const ouvir = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || ehCampo(e.target ?? document))
        return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, [atalhos]);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor="busca-tabela" className="texto-rotulo flex items-center gap-2">
        Buscar
        {atalhos && <Tecla>/</Tecla>}
      </label>
      <CampoTexto
        id="busca-tabela"
        ref={ref}
        type="search"
        aria-keyshortcuts={atalhos ? "/" : undefined}
        placeholder="Descrição, NCM ou NBS"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

export const TabelaDensa = <T,>({
  rotulo,
  colunas,
  linhas,
  idDa,
  rotuloDaLinha,
  ordenacao,
  aoOrdenar,
  selecionadas,
  aoSelecionar,
  aoAbrir,
  regiao,
  alturaMaxima = "max-h-80",
  atalhos = true,
}: {
  rotulo: string;
  colunas: Coluna<T>[];
  linhas: T[];
  idDa: (l: T) => string;
  rotuloDaLinha: (l: T) => string;
  ordenacao?: Ordenacao;
  aoOrdenar?: (coluna: string) => void;
  selecionadas?: ReadonlySet<string>;
  aoSelecionar?: (ids: Set<string>) => void;
  aoAbrir?: (l: T) => void;
  // Quando há `regiao` (carregando, vazio, vazio de filtro, erro), ela ocupa o lugar das linhas e o
  // cabeçalho continua visível.
  regiao?: ReactNode;
  alturaMaxima?: string;
  // Atalhos de uma tecla (j, k, x, Enter, Ctrl/⌘ A) em linha focada; Preferências os desliga.
  atalhos?: boolean;
}) => {
  const [ativa, setAtiva] = useState<string | undefined>();
  const ids = linhas.map(idDa);
  const focavel = ativa && ids.includes(ativa) ? ativa : ids[0];
  const sel = selecionadas ?? new Set<string>();
  const marcadas = ids.filter((i) => sel.has(i)).length;
  const alternar = (id: string) => {
    const novo = new Set(sel);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    aoSelecionar?.(novo);
  };
  const aoTeclar = (e: KeyboardEvent<HTMLTableRowElement>, l: T) => {
    if (e.target !== e.currentTarget) return;
    const id = idDa(l);
    const mover = (el: Element | null) => (el as HTMLElement | null)?.focus();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && aoSelecionar && atalhos) {
      e.preventDefault();
      aoSelecionar(new Set(ids));
    } else if (e.key === "ArrowDown" || (atalhos && e.key === "j")) {
      e.preventDefault();
      mover(e.currentTarget.nextElementSibling);
    } else if (e.key === "ArrowUp" || (atalhos && e.key === "k")) {
      e.preventDefault();
      mover(e.currentTarget.previousElementSibling);
    } else if (e.key === "Enter" && aoAbrir) {
      e.preventDefault();
      aoAbrir(l);
    } else if (atalhos && e.key === "x" && aoSelecionar) {
      e.preventDefault();
      alternar(id);
    }
  };
  return (
    <RegiaoRolavel rotulo={rotulo} className={cn("overflow-auto bg-papel", alturaMaxima)}>
      <table className="w-full border-collapse text-left">
        <thead className="sticky top-0 z-10 bg-papel">
          <tr className="border-b border-borda">
            {aoSelecionar && (
              <th scope="col" className="w-10 px-(--celula-x)">
                <Checkbox
                  aria-label="Selecionar todas as linhas visíveis"
                  checked={
                    marcadas === 0 ? false : marcadas === ids.length ? true : "indeterminate"
                  }
                  disabled={ids.length === 0}
                  onCheckedChange={(v) => aoSelecionar(v === true ? new Set(ids) : new Set())}
                />
              </th>
            )}
            {colunas.map((c) => {
              const direita = c.tipo === "numero" || c.tipo === "codigo";
              const sentido = ordenacao?.coluna === c.id ? ordenacao.sentido : undefined;
              return (
                <th
                  key={c.id}
                  scope="col"
                  aria-sort={
                    c.ordenavel
                      ? sentido === "asc"
                        ? "ascending"
                        : sentido === "desc"
                          ? "descending"
                          : "none"
                      : undefined
                  }
                  className={cn("texto-rotulo text-grafite", direita ? "text-right" : "text-left")}
                >
                  {c.ordenavel && aoOrdenar ? (
                    <button
                      type="button"
                      onClick={() => aoOrdenar(c.id)}
                      className={cn(
                        "texto-rotulo flex h-(--linha) w-full cursor-pointer whitespace-nowrap items-center gap-1 px-(--celula-x) hover:bg-realce",
                        direita ? "justify-end" : "justify-start",
                        sentido ? "text-tinta" : "text-grafite",
                      )}
                    >
                      {c.titulo}
                      <IconeOrdem sentido={sentido} />
                    </button>
                  ) : (
                    <span
                      className={cn(
                        "flex h-(--linha) items-center px-(--celula-x)",
                        direita ? "justify-end" : "justify-start",
                      )}
                    >
                      {c.titulo}
                    </span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {regiao ? (
            <tr>
              <td colSpan={colunas.length + (aoSelecionar ? 1 : 0)}>{regiao}</td>
            </tr>
          ) : (
            linhas.map((l) => {
              const id = idDa(l);
              const marcada = sel.has(id);
              return (
                <tr
                  key={id}
                  tabIndex={id === focavel ? 0 : -1}
                  data-selecionada={marcada}
                  onFocus={(e) => e.target === e.currentTarget && setAtiva(id)}
                  onKeyDown={(e) => aoTeclar(e, l)}
                  onDoubleClick={() => aoAbrir?.(l)}
                  className="h-(--linha) scroll-mt-(--linha) border-b border-divisor hover:bg-realce data-[selecionada=true]:bg-realce"
                >
                  {aoSelecionar && (
                    <td className="w-10 px-(--celula-x)">
                      <Checkbox
                        aria-label={`Selecionar ${rotuloDaLinha(l)}`}
                        checked={marcada}
                        onCheckedChange={() => alternar(id)}
                      />
                    </td>
                  )}
                  {colunas.map((c) => (
                    <td
                      key={c.id}
                      className={cn("px-(--celula-x) py-(--celula-y) align-middle", alinhamento(c))}
                    >
                      {c.celula(l)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </RegiaoRolavel>
  );
};
