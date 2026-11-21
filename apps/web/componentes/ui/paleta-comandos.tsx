"use client";

import { Command } from "cmdk";
import { Dialog, VisuallyHidden } from "radix-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Botao } from "./botao";
import { classeCampo } from "./campo";
import { cn } from "./cn";
import { limparCnpj, problemaDoCnpj } from "./cnpj";
import { IconeBusca, IconeCarregando } from "./icones";
import { Tecla } from "./tecla";

export type EmpresaAtendida = {
  id: string;
  razaoSocial: string;
  cnpj: string;
  regime: string;
  arquivada?: boolean;
};

export type DestinoPaleta = { id: string; rotulo: string; atalho?: string };

const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Ctrl/⌘ K abre a paleta em qualquer tela (arquitetura de informação, 4.2 e 4.3). A página
// intercepta o atalho porque alguns navegadores o usam na barra de busca ou de endereço.
export const useAtalhoPaleta = (abrir: () => void) => {
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        abrir();
      }
    };
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, [abrir]);
};

export const GatilhoPaleta = ({ aoClicar }: { aoClicar: () => void }) => (
  <Botao
    variante="secundario"
    onClick={aoClicar}
    aria-keyshortcuts="Control+K Meta+K"
    className="gap-3"
  >
    Busca e comandos
    <Tecla>Ctrl/⌘ K</Tecla>
  </Botao>
);

const item =
  "texto-corpo flex min-h-(--controle) cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-1 text-tinta data-[selected=true]:bg-realce";

// Três grupos, nesta ordem: Empresas atendidas, Ir para, Ações. Sem digitar, as cinco recentes
// (a mais recente, fora a ativa, primeiro). Digitando, busca razão social e CNPJ com ou sem
// pontuação e com dígitos parciais; arquivadas por último. Enter abre; Shift+Enter, em nova aba.
export const PaletaComandos = ({
  aberta,
  aoMudarAberta,
  empresas,
  ativaId,
  irPara,
  acoes,
  aoEscolherEmpresa,
  aoEscolherDestino,
  aoCadastrarComCnpj,
  carregando,
  buscaInicial = "",
}: {
  aberta: boolean;
  aoMudarAberta: (a: boolean) => void;
  // Já em ordem de recência, a mais recente primeiro.
  empresas: EmpresaAtendida[];
  ativaId?: string;
  irPara: DestinoPaleta[];
  acoes: DestinoPaleta[];
  aoEscolherEmpresa: (e: EmpresaAtendida, novaAba: boolean) => void;
  aoEscolherDestino: (d: DestinoPaleta) => void;
  aoCadastrarComCnpj: (cnpj: string) => void;
  carregando?: boolean;
  buscaInicial?: string;
}) => {
  const [busca, setBusca] = useState(buscaInicial);
  const [novaAba, setNovaAba] = useState(false);
  // A paleta abre de qualquer lugar (Ctrl/⌘ K), então o foco volta a quem o tinha, e não a um gatilho.
  const anterior = useRef<Element | null>(null);
  const fechar = () => aoMudarAberta(false);

  const q = normalizar(busca.trim());
  const digitos = limparCnpj(busca);
  const cnpjValido = digitos.length === 14 && problemaDoCnpj(digitos) === null;
  const filtrar = <T extends { rotulo: string }>(xs: T[]) =>
    q ? xs.filter((x) => normalizar(x.rotulo).includes(q)) : xs;

  const candidatas = empresas.filter((e) => e.id !== ativaId);
  const achadas = q
    ? empresas
        .filter(
          (e) =>
            normalizar(e.razaoSocial).includes(q) ||
            (digitos.length >= 3 && limparCnpj(e.cnpj).includes(digitos)),
        )
        .sort((a, b) => Number(!!a.arquivada) - Number(!!b.arquivada))
    : candidatas.slice(0, 5);
  const destinos = filtrar(irPara.map((d) => ({ ...d, rotulo: d.rotulo })));
  const comandos = filtrar(acoes.map((d) => ({ ...d, rotulo: d.rotulo })));
  const nada = !achadas.length && !destinos.length && !comandos.length;
  const carteiraVazia = empresas.length === 0;

  return (
    <Dialog.Root
      open={aberta}
      onOpenChange={(a) => {
        if (!a) setBusca("");
        aoMudarAberta(a);
      }}
    >
      <Dialog.Portal>
        {/* Sem animação de saída: a de 100 ms mantém a paleta montada e atrasa a reabertura com Ctrl/⌘ K. */}
        <Dialog.Overlay className="fixed inset-0 z-40 bg-papel/80 data-[state=open]:animate-veu-entra" />
        <Dialog.Content
          onKeyDownCapture={(e) => setNovaAba(e.shiftKey)}
          onOpenAutoFocus={() => {
            anterior.current = document.activeElement;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (anterior.current instanceof HTMLElement) anterior.current.focus();
          }}
          className="fixed top-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-lg bg-elevada text-tinta shadow-dialogo data-[state=open]:animate-caixa-entra"
        >
          <VisuallyHidden.Root>
            <Dialog.Title>Busca e comandos</Dialog.Title>
            <Dialog.Description>
              Troque de Empresa atendida, vá para uma tela ou execute uma ação. Use as setas e
              Enter.
            </Dialog.Description>
          </VisuallyHidden.Root>
          <Command label="Busca e comandos" shouldFilter={false} loop>
            <div className="relative p-2">
              <IconeBusca className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-grafite" />
              <Command.Input
                value={busca}
                onValueChange={setBusca}
                placeholder="Razão social, CNPJ, tela ou ação"
                className={cn(classeCampo, "pl-9")}
              />
            </div>
            <Command.List className="max-h-96 overflow-y-auto p-1">
              {carregando && (
                <Command.Item
                  disabled
                  value="carregando"
                  className="texto-legenda flex min-h-(--controle) items-center gap-2 px-3 text-grafite"
                >
                  <IconeCarregando />
                  Carregando Empresas atendidas…
                </Command.Item>
              )}
              {!carregando && achadas.length > 0 && (
                <Command.Group
                  heading="Empresas atendidas"
                  className="[&_[cmdk-group-heading]]:texto-rotulo [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-grafite"
                >
                  {achadas.map((e) => (
                    <Command.Item
                      key={e.id}
                      value={`empresa-${e.id}`}
                      onSelect={() => {
                        aoEscolherEmpresa(e, novaAba);
                        fechar();
                      }}
                      className={item}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">
                          {e.razaoSocial}
                          {e.arquivada && <span className="text-grafite">, arquivada</span>}
                        </span>
                        <span className="texto-legenda text-grafite">
                          <span className="texto-codigo">{e.cnpj}</span>, {e.regime}
                        </span>
                      </span>
                      {e.id === ativaId && (
                        <span className="texto-legenda text-grafite">ativa</span>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {!carregando && !carteiraVazia && destinos.length > 0 && (
                <Grupo titulo="Ir para">
                  {destinos.map((d) => (
                    <Command.Item
                      key={d.id}
                      value={`ir-${d.id}`}
                      onSelect={() => {
                        aoEscolherDestino(d);
                        fechar();
                      }}
                      className={item}
                    >
                      {d.rotulo}
                      {d.atalho && <Tecla>{d.atalho}</Tecla>}
                    </Command.Item>
                  ))}
                </Grupo>
              )}
              {!carregando && comandos.length > 0 && (
                <Grupo titulo="Ações">
                  {comandos.map((d) => (
                    <Command.Item
                      key={d.id}
                      value={`acao-${d.id}`}
                      onSelect={() => {
                        aoEscolherDestino(d);
                        fechar();
                      }}
                      className={item}
                    >
                      {d.rotulo}
                      {d.atalho && <Tecla>{d.atalho}</Tecla>}
                    </Command.Item>
                  ))}
                </Grupo>
              )}
              {!carregando && cnpjValido && !achadas.length && (
                <Command.Item
                  value="cadastrar-cnpj"
                  onSelect={() => {
                    aoCadastrarComCnpj(digitos);
                    fechar();
                  }}
                  className={item}
                >
                  Cadastrar Empresa atendida com este CNPJ
                </Command.Item>
              )}
              {!carregando && nada && !cnpjValido && (
                // Uma lista sem opção é inválida (aria-required-children): a mensagem é uma opção
                // desabilitada, anunciada como as demais.
                <Command.Item
                  disabled
                  value="sem-resultado"
                  className="texto-legenda flex min-h-(--controle) items-center px-3 text-grafite"
                >
                  Nenhuma Empresa atendida encontrada.
                </Command.Item>
              )}
            </Command.List>
            <p className="texto-legenda flex flex-wrap gap-x-4 gap-y-1 border-t border-divisor px-3 py-2 text-grafite">
              <span>
                <Tecla>Enter</Tecla> abre
              </span>
              <span>
                <Tecla>Shift Enter</Tecla> abre em nova aba
              </span>
              <span>
                <Tecla>Esc</Tecla> fecha
              </span>
            </p>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <Command.Group
    heading={titulo}
    className="[&_[cmdk-group-heading]]:texto-rotulo [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-grafite"
  >
    {children}
  </Command.Group>
);
