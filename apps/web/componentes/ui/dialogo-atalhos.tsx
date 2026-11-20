"use client";

import Link from "next/link";
import { Dialog } from "radix-ui";
import { Botao } from "./botao";
import { IconeFechar } from "./icones";
import { Tecla } from "./tecla";

export type Atalho = { teclas: string; acao: string };
export type GrupoDeAtalhos = { titulo: string; atalhos: Atalho[] };

// `?` abre a lista de atalhos da tela (arquitetura de informação, 4.3). Atalhos de uma tecla só
// valem fora de campo de texto e podem ser desligados em Preferências (WCAG 2.1.4).
export const DialogoAtalhos = ({
  aberto,
  aoMudarAberto,
  grupos,
  hrefPreferencias,
}: {
  aberto: boolean;
  aoMudarAberto: (a: boolean) => void;
  grupos: GrupoDeAtalhos[];
  hrefPreferencias: string;
}) => (
  <Dialog.Root open={aberto} onOpenChange={aoMudarAberto}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-papel/80" />
      <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg bg-elevada p-6 text-tinta shadow-dialogo">
        <div className="flex items-start justify-between gap-3">
          <Dialog.Title className="texto-titulo-bloco">Atalhos de teclado</Dialog.Title>
          <Dialog.Close asChild>
            <Botao variante="secundario" tamanho="icone" aria-label="Fechar atalhos">
              <IconeFechar />
            </Botao>
          </Dialog.Close>
        </div>
        <Dialog.Description className="texto-legenda text-grafite">
          Atalhos de uma tecla só valem com o foco fora de campo de texto. Você pode desligá-los em{" "}
          <Link href={hrefPreferencias} className="text-nota underline underline-offset-2">
            Preferências
          </Link>
          .
        </Dialog.Description>
        {grupos.map((g) => (
          <section key={g.titulo} aria-label={g.titulo} className="flex flex-col gap-1">
            <h3 className="texto-rotulo text-grafite">{g.titulo}</h3>
            <ul>
              {g.atalhos.map((a) => (
                <li
                  key={a.teclas}
                  className="texto-tabela flex items-center justify-between gap-4 border-b border-divisor py-1.5"
                >
                  <span>{a.acao}</span>
                  <Tecla>{a.teclas}</Tecla>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);
