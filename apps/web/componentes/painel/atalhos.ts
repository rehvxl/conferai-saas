"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { usePreferencias } from "./preferencias";

const ehCampo = (alvo: EventTarget | null) =>
  alvo instanceof HTMLElement && !!alvo.closest("input, textarea, select, [contenteditable]");
const temDialogoAberto = () =>
  !!document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]');

// Atalho de uma tecla (arquitetura de informação, 4.3): só vale com o foco fora de campo de texto e
// sem diálogo ou menu aberto, e Preferências o desliga (WCAG 2.1.4). `Shift` diz se a combinação
// exige a tecla Shift (Shift+C, Shift+E).
export const useAtalho = (
  tecla: string,
  aoAcionar: () => void,
  { shift = false, habilitado = true }: { shift?: boolean; habilitado?: boolean } = {},
) => {
  const { preferencias } = usePreferencias();
  const acionar = useRef(aoAcionar);
  acionar.current = aoAcionar;
  const ativo = habilitado && preferencias.atalhos;
  useEffect(() => {
    if (!ativo) return;
    const ouvir = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.shiftKey !== shift || e.key.toLowerCase() !== tecla.toLowerCase()) return;
      if (ehCampo(e.target) || temDialogoAberto()) return;
      e.preventDefault();
      acionar.current();
    };
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, [ativo, tecla, shift]);
};

// `g` e depois uma letra leva a uma tela; `?` abre a lista de atalhos. Mesmas regras de foco.
export const useAtalhosGlobais = ({
  destinos,
  aoPedirAjuda,
}: {
  destinos: Record<string, string>;
  aoPedirAjuda: () => void;
}) => {
  const { preferencias } = usePreferencias();
  const aguardando = useRef(0);
  const destinosRef = useRef(destinos);
  destinosRef.current = destinos;
  const ajuda = useRef(aoPedirAjuda);
  ajuda.current = aoPedirAjuda;
  const router = useRouter();
  useEffect(() => {
    if (!preferencias.atalhos) return;
    const ouvir = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (ehCampo(e.target) || temDialogoAberto()) return;
      if (e.key === "?") {
        e.preventDefault();
        ajuda.current();
        return;
      }
      if (e.shiftKey) return;
      const agora = Date.now();
      if (e.key === "g") {
        aguardando.current = agora;
        return;
      }
      const destino = destinosRef.current[e.key];
      if (destino && agora - aguardando.current < 1000) {
        aguardando.current = 0;
        e.preventDefault();
        router.push(destino);
      }
    };
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, [preferencias.atalhos, router]);
};
