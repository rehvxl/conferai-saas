"use client";

import { Progress, Toast } from "radix-ui";
import type { ReactNode } from "react";
import { Botao } from "./botao";
import { cn } from "./cn";
import { IconeCarregando, IconeConfirmada, IconeDivergente } from "./icones";

// Tarefa em segundo plano (arquitetura de informação, 7.3): diz o que está fazendo e a Versão das
// tabelas usada, mostra a contagem, deixa sair da tela, avisa ao concluir e oferece repetir só o que
// falhou. Em andamento não some sozinha (duration infinita); concluída some em alguns segundos.
export type EstadoTarefa =
  | { tipo: "andamento"; feitos: number; total: number }
  | { tipo: "concluida"; total: number }
  | { tipo: "falhas"; total: number; falharam: number };

export const ProvedorToasts = ({ children }: { children: ReactNode }) => (
  <Toast.Provider label="Notificações" swipeDirection="right">
    {children}
  </Toast.Provider>
);

export const ViewportToasts = ({ className }: { className?: string }) => (
  <Toast.Viewport
    className={cn(
      "fixed right-4 bottom-4 z-50 flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2",
      className,
    )}
  />
);

export const ToastTarefa = ({
  titulo,
  versaoId,
  estado,
  aberto,
  aoMudarAberto,
  aoCancelar,
  aoRepetir,
  unidade = "Itens",
}: {
  titulo: string;
  // O que a tarefa processa: Itens (Classificação), documentos (Auditoria).
  unidade?: string;
  versaoId: string;
  estado: EstadoTarefa;
  aberto: boolean;
  aoMudarAberto: (a: boolean) => void;
  aoCancelar?: () => void;
  aoRepetir?: () => void;
}) => {
  const andamento = estado.tipo === "andamento";
  const Icone = andamento
    ? IconeCarregando
    : estado.tipo === "falhas"
      ? IconeDivergente
      : IconeConfirmada;
  const cor =
    estado.tipo === "falhas"
      ? "text-erro-texto"
      : andamento
        ? "text-grafite"
        : "text-sucesso-texto";
  return (
    <Toast.Root
      open={aberto}
      onOpenChange={aoMudarAberto}
      duration={andamento ? Number.POSITIVE_INFINITY : 8000}
      type={andamento ? "background" : "foreground"}
      className="flex flex-col gap-2 rounded-md bg-elevada p-3 text-tinta shadow-popover data-[state=closed]:animate-sai data-[state=open]:animate-toast-entra data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)"
    >
      <div className="flex items-start gap-2">
        <Icone className={cn("mt-0.5 shrink-0", cor)} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Toast.Title className="texto-rotulo">{titulo}</Toast.Title>
          <Toast.Description className="texto-legenda text-grafite">
            {estado.tipo === "andamento" && (
              <>
                <span className="texto-numero">
                  {estado.feitos} de {estado.total}
                </span>{" "}
                {unidade}. Você pode sair desta tela, avisamos ao concluir.
              </>
            )}
            {estado.tipo === "concluida" && (
              <>
                <span className="texto-numero">{estado.total}</span> {unidade} concluídos.
              </>
            )}
            {estado.tipo === "falhas" && (
              <>
                <span className="texto-numero">{estado.total - estado.falharam}</span> {unidade}{" "}
                concluídos, <span className="texto-numero">{estado.falharam}</span> falharam.
              </>
            )}{" "}
            Versão das tabelas <span className="texto-codigo">{versaoId}</span>.
          </Toast.Description>
        </div>
        <Toast.Close asChild>
          <Botao variante="fantasma" className="px-2">
            {andamento ? "Ocultar" : "Dispensar"}
          </Botao>
        </Toast.Close>
      </div>
      {estado.tipo === "andamento" && (
        <Progress.Root
          value={estado.feitos}
          max={estado.total}
          aria-label={`${titulo}, ${estado.feitos} de ${estado.total}`}
          className="h-1 overflow-hidden rounded-sm bg-divisor"
        >
          <Progress.Indicator
            className="h-full w-full origin-left bg-acao-fundo transition-transform"
            style={{ transform: `scaleX(${estado.feitos / estado.total})` }}
          />
        </Progress.Root>
      )}
      <div className="flex justify-end gap-2">
        {andamento && aoCancelar && (
          <Toast.Action altText="Cancelar a tarefa" asChild>
            <Botao variante="secundario" onClick={aoCancelar}>
              Cancelar
            </Botao>
          </Toast.Action>
        )}
        {estado.tipo === "falhas" && aoRepetir && (
          <Toast.Action altText="Repetir só o que falhou" asChild>
            <Botao variante="secundario" onClick={aoRepetir}>
              Repetir só o que falhou
            </Botao>
          </Toast.Action>
        )}
      </div>
    </Toast.Root>
  );
};
