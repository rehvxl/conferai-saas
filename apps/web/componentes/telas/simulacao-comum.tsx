"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatarDecimal } from "../../dominio/formatar";
import type { EstadoDoItem, Simulacao } from "../../dominio/tipos";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";

export const link = "text-nota underline underline-offset-2 rounded-sm";
export const verPlano = (
  <Botao asChild variante="secundario">
    <Link href="/conta/plano">Ver Plano</Link>
  </Botao>
);
export const estadoVisual = (e: EstadoDoItem) => (e === "sem-classificacao" ? "sugerida" : e);
export const dependeDeSugerida = (s: Simulacao) =>
  s.itens.filter((i) => i.estado === "sugerida" || i.estado === "a-revisar");

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section aria-label={titulo} className="flex min-w-0 flex-col gap-3">
    <h2 className="texto-titulo-secao border-b border-divisor pb-2">{titulo}</h2>
    {children}
  </section>
);

export const AvisoDeDependencia = ({ itens }: { itens: { descricao: string }[] }) => (
  <Aviso
    tom="aviso"
    titulo={`O resultado depende de ${itens.length} ${itens.length === 1 ? "Item com Classificação" : "Itens com Classificação"} apenas sugerida`}
  >
    {itens.map((i) => i.descricao).join("; ")}. Confirme a Classificação no painel do Item para o
    resultado não depender de algo não confirmado.
  </Aviso>
);

// Os textos da memória já vêm formatados ("1.000,00") ou em decimal ("1250.00"): só formata o segundo.
export const formatarDecimalSeNumero = (t: string) =>
  /^\d+\.\d{2}$/.test(t) ? formatarDecimal(t) : t;
export const somar = (...v: string[]) => {
  const c = v
    .reduce((s, t) => s + BigInt(t.replace(".", "")), 0n)
    .toString()
    .padStart(3, "0");
  return `${c.slice(0, -2)}.${c.slice(-2)}`;
};
