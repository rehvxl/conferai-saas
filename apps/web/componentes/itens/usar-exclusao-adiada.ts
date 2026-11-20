"use client";

import { useEffect, useRef } from "react";

export const JANELA_DE_DESFAZER_MS = 8000;

// Excluir Item desfaz por alguns segundos, sem diálogo (arquitetura de informação, 7.5): a exclusão só vai à
// API depois da janela; `cancelar` (Desfazer) a impede, e sair da tela dentro da janela a confirma. Fechar a
// aba dentro dela perde a exclusão e o Item fica (falha segura).
export const useExclusaoAdiada = (acoes: {
  excluir: (id: string) => Promise<string | undefined>;
  aoConcluir?: (id: string) => void;
  aoFalhar: (id: string, erro: string) => void;
}) => {
  const pendentes = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const ultimas = useRef(acoes);
  ultimas.current = acoes;

  const enviar = async (id: string, concluir: boolean) => {
    const erro = await ultimas.current.excluir(id);
    if (erro) ultimas.current.aoFalhar(id, erro);
    else if (concluir) ultimas.current.aoConcluir?.(id);
  };
  const cancelar = (id: string) => {
    clearTimeout(pendentes.current.get(id));
    pendentes.current.delete(id);
  };
  const agendar = (id: string) => {
    cancelar(id);
    pendentes.current.set(
      id,
      setTimeout(() => {
        pendentes.current.delete(id);
        void enviar(id, true);
      }, JANELA_DE_DESFAZER_MS),
    );
  };
  const cancelarTodas = () => {
    for (const id of [...pendentes.current.keys()]) cancelar(id);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: só a limpeza da desmontagem, que lê as pendências por ref
  useEffect(() => {
    const lista = pendentes.current;
    return () => {
      for (const [id, t] of lista) {
        clearTimeout(t);
        void enviar(id, false);
      }
      lista.clear();
    };
  }, []);

  return { agendar, cancelar, cancelarTodas };
};
