"use client";

import type { TarefaClassificarTodos } from "@conferai/contratos";
import { useCallback, useEffect, useState } from "react";
import {
  classificarTodos,
  consultarClassificarTodos,
} from "../../app/(painel)/empresas/[empresaId]/itens/acoes";

// "Classificar todos" com a API (I1, padrão 7.3): o job roda no worker; aqui só se inicia a tarefa e se
// consulta o progresso a cada `INTERVALO_MS`, até ela terminar. O id fica na sessão do navegador: quem sai da
// tela e volta encontra o resultado (o job segue no servidor).
export const INTERVALO_MS = 1500;

const chave = (empresaId: string) => `classificar-todos:${empresaId}`;
const guardado = (empresaId: string, id?: string) => {
  try {
    if (id === undefined) return sessionStorage.getItem(chave(empresaId));
    if (id) sessionStorage.setItem(chave(empresaId), id);
    else sessionStorage.removeItem(chave(empresaId));
  } catch {
    // sem armazenamento (janela privada): a tarefa só não é retomada ao voltar
  }
  return null;
};

export const terminou = (t: TarefaClassificarTodos) =>
  t.status === "concluido" || t.status === "falhou";

// Quantos já passaram por uma resposta (sugeridos, a revisar, sem vaga ou erro): o que a barra mostra.
export const processados = (t: TarefaClassificarTodos) => t.progresso.total - t.progresso.pendentes;

export const usarClassificarTodos = (empresaId: string) => {
  const [tarefaId, setTarefaId] = useState<string | null>(null);
  const [tarefa, setTarefa] = useState<TarefaClassificarTodos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [iniciando, setIniciando] = useState(false);
  const [toastAberto, setToastAberto] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao entrar na tela
  useEffect(() => {
    const id = guardado(empresaId);
    if (id) setTarefaId(id);
  }, []);

  useEffect(() => {
    if (!tarefaId) return;
    let vivo = true;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const encerrar = () => {
      guardado(empresaId, "");
      setTarefaId(null);
    };
    const consultar = async () => {
      let r: Awaited<ReturnType<typeof consultarClassificarTodos>>;
      try {
        r = await consultarClassificarTodos(empresaId, tarefaId);
      } catch {
        // tarefa que a API já não conhece (ou rede caída): deixa de acompanhar, sem alarde
        if (vivo) encerrar();
        return;
      }
      if (!vivo) return;
      if (!r.ok) {
        encerrar();
        setErro(r.erro);
        return;
      }
      setTarefa(r.tarefa);
      if (terminou(r.tarefa)) {
        encerrar();
        setToastAberto(true);
        return;
      }
      relogio = setTimeout(consultar, INTERVALO_MS);
    };
    consultar();
    return () => {
      vivo = false;
      clearTimeout(relogio);
    };
  }, [tarefaId, empresaId]);

  const iniciar = useCallback(async () => {
    setErro(null);
    setTarefa(null);
    setIniciando(true);
    const r = await classificarTodos(empresaId);
    setIniciando(false);
    if (!r.ok) return setErro(r.erro);
    guardado(empresaId, r.tarefaId);
    setTarefaId(r.tarefaId);
  }, [empresaId]);

  return {
    andamento: iniciando || tarefaId !== null,
    // Em andamento ou terminada; `null` antes de iniciar e depois de dispensada.
    tarefa,
    erro,
    toastAberto,
    iniciar,
    dispensar: () => {
      setTarefa(null);
      setErro(null);
    },
    fecharToast: () => setToastAberto(false),
  };
};
