"use client";

import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { Botao } from "./botao";
import { IconeSeta } from "./icones";
import { Tecla } from "./tecla";

export type ItemMenu = {
  rotulo: string;
  // Navegação (`href`) ou ação (`aoEscolher`); nunca os dois.
  href?: string;
  aoEscolher?: () => void;
  atalho?: string;
  desabilitado?: boolean;
  // Filete acima do item, para separar grupos (Sair, Administração).
  separador?: boolean;
};

const classeItem =
  "texto-corpo flex min-h-(--controle) cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-1 text-tinta no-underline outline-none data-[highlighted]:bg-realce data-[disabled]:cursor-not-allowed data-[disabled]:text-grafite";

// Menu de navegação ou de ações (Avulsas, Conta, Exportar). Setas movem, Enter escolhe, Esc fecha e o
// foco volta ao gatilho. Não modal: o resto da página continua na árvore de acessibilidade.
export const MenuSuspenso = ({
  rotulo,
  gatilho,
  itens,
  alinhar = "start",
  variante = "secundario",
  abertoInicial,
  aberto,
  aoMudarAberto,
  atalhoDoGatilho,
}: {
  // Nome acessível do menu.
  rotulo: string;
  gatilho: ReactNode;
  itens: ItemMenu[];
  alinhar?: "start" | "end";
  variante?: "secundario" | "fantasma";
  abertoInicial?: boolean;
  // Controlado quando um atalho abre o menu (Shift+E, em Exportar).
  aberto?: boolean;
  aoMudarAberto?: (a: boolean) => void;
  atalhoDoGatilho?: string;
}) => (
  <DropdownMenu.Root
    modal={false}
    defaultOpen={abertoInicial}
    open={aberto}
    onOpenChange={aoMudarAberto}
  >
    <DropdownMenu.Trigger asChild>
      <Botao
        variante={variante}
        aria-keyshortcuts={atalhoDoGatilho ? atalhoDoGatilho.replace(/\s/g, "+") : undefined}
        className="gap-2"
      >
        {gatilho}
        <IconeSeta />
      </Botao>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align={alinhar}
        sideOffset={4}
        aria-label={rotulo}
        // O Radix põe `outline: none` em linha no contêiner, que recebe o foco quando o menu abre sem
        // teclado; o anel do sistema (2 px, `foco`) volta com `!`.
        className="z-50 min-w-56 origin-(--radix-dropdown-menu-content-transform-origin) rounded-md bg-elevada p-1 text-tinta shadow-popover data-[state=closed]:animate-sai data-[state=open]:animate-menu-entra focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-foco! focus-visible:outline-solid!"
      >
        {itens.map((i) => (
          <div key={i.rotulo}>
            {i.separador && <DropdownMenu.Separator className="my-1 h-px bg-divisor" />}
            <DropdownMenu.Item
              asChild={!!i.href}
              disabled={i.desabilitado}
              onSelect={i.aoEscolher}
              className={classeItem}
            >
              {i.href ? (
                <Link href={i.href}>
                  {i.rotulo}
                  {i.atalho && <Tecla>{i.atalho}</Tecla>}
                </Link>
              ) : (
                <span>
                  {i.rotulo}
                  {i.atalho && <Tecla>{i.atalho}</Tecla>}
                </span>
              )}
            </DropdownMenu.Item>
          </div>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);
