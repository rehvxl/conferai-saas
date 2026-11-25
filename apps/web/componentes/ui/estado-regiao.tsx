import type { ReactNode } from "react";
import { Aviso } from "./aviso";
import { Botao } from "./botao";
import { cn } from "./cn";
import { IconeCarregando } from "./icones";

type Acao = { rotulo: string; aoClicar: () => void };

// Forma do esqueleto (7.2): imita o que vai chegar. `indicador` mostra só o texto e o ícone, para
// regiões de forma variável, em que um esqueleto prometeria o que pode não vir. Sem `forma`, são
// barras genéricas (as telas que já usavam continuam iguais).
export type FormaCarregando = "tabela" | "bloco" | "lista" | "indicador";

// Os estados de uma região com dados (arquitetura de informação, 7.2). Vazio diz o que pertence ali
// e oferece uma ação; vazio de filtro é outro estado e oferece "limpar filtros"; erro diz o que
// quebrou e o que fazer, e com `faixa` os dados já carregados permanecem abaixo.
export const EstadoRegiao = (
  p:
    | {
        tipo: "carregando";
        titulo?: string;
        forma?: FormaCarregando;
        // Linhas da tabela, da lista ou do bloco de texto.
        linhas?: number;
        // Colunas da tabela (a primeira ocupa o resto da largura).
        colunas?: number;
        className?: string;
      }
    | {
        tipo: "vazio" | "vazio-filtro";
        titulo: string;
        descricao: ReactNode;
        acao: Acao;
        className?: string;
      }
    | {
        tipo: "erro";
        titulo: string;
        descricao: ReactNode;
        acao: Acao;
        faixa?: boolean;
        className?: string;
      },
) => {
  if (p.tipo === "carregando") {
    return (
      <div role="status" aria-busy="true" className={cn("flex flex-col gap-2 p-3", p.className)}>
        <p className="texto-legenda flex items-center gap-2 text-grafite">
          <IconeCarregando />
          {p.titulo ?? "Carregando"}
        </p>
        {p.forma !== "indicador" && (
          // Esqueleto do que vai chegar, só depois de 150 ms; o texto de status já está visível.
          <div aria-hidden="true" className="esqueleto-surge">
            <Esqueleto forma={p.forma} linhas={p.linhas} colunas={p.colunas} />
          </div>
        )}
      </div>
    );
  }
  if (p.tipo === "erro" && p.faixa) {
    return (
      <Aviso
        tom="erro"
        titulo={p.titulo}
        acao={
          <Botao variante="secundario" onClick={p.acao.aoClicar}>
            {p.acao.rotulo}
          </Botao>
        }
        className={p.className}
      >
        {p.descricao}
      </Aviso>
    );
  }
  return (
    <div
      role={p.tipo === "erro" ? "alert" : "status"}
      className={cn("flex max-w-prose flex-col items-start gap-3 p-6", p.className)}
    >
      <h3 className="texto-titulo-bloco">{p.titulo}</h3>
      <p className="texto-corpo text-grafite">{p.descricao}</p>
      <Botao variante={p.tipo === "vazio" ? "primario" : "secundario"} onClick={p.acao.aoClicar}>
        {p.acao.rotulo}
      </Botao>
    </div>
  );
};

// Larguras que se alternam, para o esqueleto não parecer uma grade de retângulos iguais.
const LARGURAS_CELULA = ["w-3/5", "w-2/5", "w-4/5", "w-1/2", "w-3/4", "w-2/5"];
const LARGURAS_TEXTO = ["w-full", "w-11/12", "w-4/5"];

const barra = (classe: string) => (
  <div className={cn("motion-safe:animate-pulse rounded-sm bg-painel", classe)} />
);

const Esqueleto = ({
  forma,
  linhas,
  colunas = 4,
}: {
  forma?: FormaCarregando;
  linhas?: number;
  colunas?: number;
}) => {
  if (forma === "tabela") {
    // Mesma altura de linha da TabelaDensa (--linha); números à direita, como nas tabelas reais.
    const celulas = (altura: string, r: number) =>
      Array.from({ length: colunas }, (_, c) =>
        c === 0 ? (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
            key={c}
            className="min-w-0 flex-1"
          >
            {barra(cn(altura, LARGURAS_CELULA[r % LARGURAS_CELULA.length]))}
          </div>
        ) : (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
            key={c}
            className="ml-auto flex w-16 shrink-0 justify-end"
          >
            {barra(cn(altura, "w-full"))}
          </div>
        ),
      );
    return (
      <div className="flex flex-col">
        <div className="flex h-(--linha) items-center gap-4 border-b border-divisor px-(--celula-x)">
          {celulas("h-2", 0)}
        </div>
        {Array.from({ length: linhas ?? 6 }, (_, r) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
            key={r}
            className="flex h-(--linha) items-center gap-4 border-b border-divisor px-(--celula-x)"
          >
            {celulas("h-3", r)}
          </div>
        ))}
      </div>
    );
  }
  if (forma === "lista") {
    return (
      <div className="flex flex-col">
        {Array.from({ length: linhas ?? 4 }, (_, r) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
            key={r}
            className="flex flex-col gap-1.5 border-b border-divisor px-(--celula-x) py-3"
          >
            {barra(cn("h-3", LARGURAS_CELULA[r % LARGURAS_CELULA.length]))}
            {barra("h-2.5 w-2/5")}
          </div>
        ))}
      </div>
    );
  }
  if (forma === "bloco") {
    const total = linhas ?? 4;
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: total }, (_, r) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
            key={r}
            className="flex flex-col"
          >
            {barra(
              cn("h-3", r === total - 1 ? "w-1/2" : LARGURAS_TEXTO[r % LARGURAS_TEXTO.length]),
            )}
          </div>
        ))}
      </div>
    );
  }
  // Sem forma: barras genéricas de altura de linha, como antes.
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: linhas ?? 4 }, (_, r) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
          key={r}
          className="h-(--linha) motion-safe:animate-pulse rounded-sm bg-painel"
        />
      ))}
    </div>
  );
};
