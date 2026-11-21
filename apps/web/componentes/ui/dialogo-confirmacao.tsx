"use client";

import { AlertDialog } from "radix-ui";
import { type ReactNode, useId, useState } from "react";
import { Botao } from "./botao";
import { CampoTexto } from "./campo";

// Confirmação destrutiva (arquitetura de informação, 7.5): só para o que não tem desfazer. Diz o que
// será perdido, nomeia o objeto e, quando `digitar` existe, exige digitar o texto (Excluir Conta).
// O foco abre em Cancelar; Esc cancela; ao fechar, o foco volta ao botão que abriu.
export const DialogoConfirmacaoDestrutiva = ({
  gatilho,
  titulo,
  descricao,
  consequencias,
  rotuloConfirmar,
  digitar,
  aoConfirmar,
  executando,
  aberto,
  aoMudarAberto,
  campos,
  erro,
}: {
  gatilho?: ReactNode;
  titulo: string;
  descricao: ReactNode;
  consequencias?: string[];
  rotuloConfirmar: string;
  digitar?: string;
  aoConfirmar: () => void;
  executando?: boolean;
  aberto?: boolean;
  aoMudarAberto?: (aberto: boolean) => void;
  // Campos além da frase (a senha, em Excluir Conta) e o erro da última tentativa, acima dos botões.
  campos?: ReactNode;
  erro?: ReactNode;
}) => {
  const [texto, setTexto] = useState("");
  const campo = useId();
  const liberado = !digitar || texto === digitar;
  return (
    <AlertDialog.Root
      open={aberto}
      onOpenChange={(a) => {
        if (!a) setTexto("");
        aoMudarAberto?.(a);
      }}
    >
      {gatilho && <AlertDialog.Trigger asChild>{gatilho}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-papel/80 data-[state=closed]:animate-sai data-[state=open]:animate-veu-entra" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg bg-elevada p-6 text-tinta shadow-dialogo data-[state=closed]:animate-sai data-[state=open]:animate-dialogo-entra">
          <AlertDialog.Title className="texto-titulo-bloco">{titulo}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="texto-corpo flex flex-col gap-2">
              <p>{descricao}</p>
              {consequencias && (
                <ul className="list-disc pl-5">
                  {consequencias.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          </AlertDialog.Description>
          {digitar && (
            <div className="flex flex-col gap-1">
              <label htmlFor={campo} className="texto-rotulo">
                Digite <span className="texto-codigo">{digitar}</span> para confirmar
              </label>
              <CampoTexto
                id={campo}
                autoComplete="off"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </div>
          )}
          {campos}
          {erro && <div role="alert">{erro}</div>}
          <div className="flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Botao variante="secundario">Cancelar</Botao>
            </AlertDialog.Cancel>
            <Botao
              variante="destrutivo"
              disabled={!liberado}
              carregando={executando}
              onClick={aoConfirmar}
            >
              {rotuloConfirmar}
            </Botao>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};
