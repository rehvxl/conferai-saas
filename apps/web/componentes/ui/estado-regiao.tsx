import type { ReactNode } from "react";
import { Aviso } from "./aviso";
import { Botao } from "./botao";
import { cn } from "./cn";
import { IconeCarregando } from "./icones";

type Acao = { rotulo: string; aoClicar: () => void };

// Os estados de uma região com dados (arquitetura de informação, 7.2). Vazio diz o que pertence ali
// e oferece uma ação; vazio de filtro é outro estado e oferece "limpar filtros"; erro diz o que
// quebrou e o que fazer, e com `faixa` os dados já carregados permanecem abaixo.
export const EstadoRegiao = (
  p:
    | { tipo: "carregando"; titulo?: string; linhas?: number; className?: string }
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
        {/* Esqueleto do que vai chegar; a barra é preenchimento, sem sombra. */}
        <div aria-hidden="true" className="flex flex-col gap-2">
          {Array.from({ length: p.linhas ?? 4 }, (_, i) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: esqueleto estático
              key={i}
              className="h-(--linha) motion-safe:animate-pulse rounded-sm bg-painel"
            />
          ))}
        </div>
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
