"use client";

import { Tabs } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { IconeCadeado } from "./icones";

export type Aba = {
  valor: string;
  rotulo: string;
  // Contagem em mono (ex.: Itens da Empresa atendida).
  contagem?: number;
  // Recurso de outro Plano: a aba aparece com a marca "Pro" e abre a explicação, em vez de sumir.
  recursoPro?: boolean;
  conteudo: ReactNode;
};

// Abas por Empresa atendida (arquitetura de informação, 4.1). A ativa leva filete de 2 px em tinta
// embaixo e texto em tinta; as outras, texto em grafite. Setas movem o foco, Tab sai da lista.
export const Abas = ({
  abas,
  value,
  onValueChange,
  rotulo,
}: {
  abas: Aba[];
  value: string;
  onValueChange: (v: string) => void;
  rotulo: string;
}) => (
  <Tabs.Root value={value} onValueChange={onValueChange} className="flex flex-col">
    <Tabs.List aria-label={rotulo} className="flex gap-1 overflow-x-auto border-b border-divisor">
      {abas.map((a) => (
        <Tabs.Trigger
          key={a.valor}
          value={a.valor}
          className={cn(
            "texto-rotulo inline-flex h-(--controle) shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 text-grafite transition-colors duration-100 hover:bg-realce active:bg-divisor",
            "data-[state=active]:border-tinta data-[state=active]:text-tinta",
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
        </Tabs.Trigger>
      ))}
    </Tabs.List>
    {abas.map((a) => (
      <Tabs.Content key={a.valor} value={a.valor} className="pt-4">
        {a.conteudo}
      </Tabs.Content>
    ))}
  </Tabs.Root>
);
