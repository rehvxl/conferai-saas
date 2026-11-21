"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Botao } from "./botao";
import { IconeFechar } from "./icones";
import { Tecla } from "./tecla";

// Lista ao lado e painel do Item aberto (arquitetura de informação, 6.3 e 6.4). Em largura menor
// que `lg` o detalhe ocupa o lugar da lista e a ação "Voltar à lista" a traz de volta. Esc fecha o
// painel quando o foco está dentro dele; ao fechar, o foco volta a quem o abriu (a linha da lista).
export const PainelMestreDetalhe = ({
  lista,
  detalhe,
  tituloDetalhe,
  rotuloFechar = "Fechar painel do Item",
  aberto,
  aoFechar,
}: {
  lista: ReactNode;
  detalhe: ReactNode;
  tituloDetalhe: string;
  // Nome acessível do botão de fechar; outras telas (documento da Auditoria) dizem o que fecham.
  rotuloFechar?: string;
  aberto: boolean;
  aoFechar: () => void;
}) => {
  const painel = useRef<HTMLElement>(null);
  const gatilho = useRef<Element | null>(null);
  const montado = useRef(false);

  // Só mexe no foco quando o painel abre ou fecha depois de montado: abrir a tela já com o painel
  // não pode roubar o foco.
  useEffect(() => {
    if (!montado.current) {
      montado.current = true;
      return;
    }
    if (aberto) {
      gatilho.current = document.activeElement;
      // Sem rolar a página: o painel fica fixo ao lado da lista, e o contador não perde a linha onde estava.
      painel.current?.focus({ preventScroll: true });
    } else if (gatilho.current instanceof HTMLElement) {
      gatilho.current.focus();
      gatilho.current = null;
    }
  }, [aberto]);

  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:data-[aberto=true]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      data-aberto={aberto}
    >
      <div className={aberto ? "hidden min-w-0 lg:block" : "min-w-0"}>{lista}</div>
      {aberto && (
        <section
          ref={painel}
          tabIndex={-1}
          aria-label={tituloDetalhe}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              aoFechar();
            }
          }}
          className="painel-detalhe flex min-w-0 flex-col gap-4 bg-painel p-4 lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:self-start lg:overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-3">
            <Botao variante="fantasma" className="lg:hidden" onClick={aoFechar}>
              Voltar à lista
            </Botao>
            <Botao
              variante="secundario"
              tamanho="icone"
              aria-label={rotuloFechar}
              aria-keyshortcuts="Escape"
              title={`${rotuloFechar} (Esc)`}
              className="ml-auto max-lg:hidden"
              onClick={aoFechar}
            >
              <IconeFechar />
            </Botao>
            <span className="texto-legenda text-grafite max-lg:hidden">
              <Tecla>Esc</Tecla> fecha
            </span>
          </div>
          {detalhe}
        </section>
      )}
    </div>
  );
};
