import { Progress } from "radix-ui";
import type { ReactNode } from "react";
import { Botao } from "./botao";

// Tarefa em segundo plano na própria tela (arquitetura de informação, 7.3): diz o que está fazendo,
// a Versão das tabelas usada, a contagem, e deixa sair da tela. Preenchimento chapado, sem sombra.
export const FaixaTarefa = ({
  titulo,
  feitos,
  total,
  versaoId,
  unidade = "Itens",
  aoCancelar,
  children,
}: {
  titulo: string;
  feitos: number;
  total: number;
  versaoId: string;
  unidade?: string;
  aoCancelar?: () => void;
  children?: ReactNode;
}) => (
  <div className="flex flex-col gap-2 bg-painel p-3">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="texto-rotulo">{titulo}</p>
      {aoCancelar && (
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      )}
    </div>
    <Progress.Root
      value={feitos}
      max={total}
      aria-label={`${titulo}, ${feitos} de ${total}`}
      className="h-1 overflow-hidden rounded-sm bg-divisor"
    >
      <Progress.Indicator
        className="h-full w-full origin-left bg-acao-fundo transition-transform"
        style={{ transform: `scaleX(${total ? feitos / total : 0})` }}
      />
    </Progress.Root>
    <p className="texto-legenda text-grafite">
      <span className="texto-numero">
        {feitos} de {total}
      </span>{" "}
      {unidade}. Você pode sair desta tela, avisamos em Avisos ao concluir. Versão das tabelas{" "}
      <span className="texto-codigo">{versaoId}</span>.
    </p>
    {children}
  </div>
);
