"use client";

import { Command } from "cmdk";
import { Popover, Checkbox as RCheckbox, Select as RSelect } from "radix-ui";
import {
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
  useId,
  useState,
} from "react";
import { cn } from "./cn";
import { mascararCnpj } from "./cnpj";
import {
  IconeBusca,
  IconeCarregando,
  IconeDivergente,
  IconeMenos,
  IconeSeta,
  IconeVerificar,
} from "./icones";

// Borda de 1 px em `borda` (3:1), fundo `painel`, 36 px. Desabilitado: borda tracejada, sem fundo.
export const classeCampo =
  "texto-corpo h-(--controle) w-full rounded-sm border border-borda bg-painel px-3 text-tinta placeholder:text-grafite hover:bg-realce disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:text-grafite disabled:hover:bg-transparent read-only:bg-transparent aria-invalid:border-erro-texto";

export const MensagemErro = ({ id, children }: { id?: string; children: ReactNode }) => (
  <p id={id} className="texto-legenda flex items-start gap-2 text-erro-texto">
    <IconeDivergente className="mt-0.5 shrink-0" />
    <span>{children}</span>
  </p>
);

type CampoProps = {
  rotulo: string;
  ajuda?: ReactNode;
  erro?: ReactNode;
  opcional?: boolean;
  children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
};

// Rótulo sempre visível acima do controle; ajuda e erro ligados por aria-describedby.
export const Campo = ({ rotulo, ajuda, erro, opcional, children }: CampoProps) => {
  const id = useId();
  const ids = [ajuda && `${id}-ajuda`, erro && `${id}-erro`].filter(Boolean).join(" ");
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="texto-rotulo text-tinta">
        {rotulo}
        {opcional && <span className="font-normal text-grafite"> (opcional)</span>}
      </label>
      {children({
        id,
        "aria-describedby": ids || undefined,
        "aria-invalid": erro ? true : undefined,
      })}
      {ajuda && (
        <p id={`${id}-ajuda`} className="texto-legenda text-grafite">
          {ajuda}
        </p>
      )}
      {erro && <MensagemErro id={`${id}-erro`}>{erro}</MensagemErro>}
    </div>
  );
};

type CampoTextoProps = InputHTMLAttributes<HTMLInputElement> & {
  carregando?: boolean;
  ref?: Ref<HTMLInputElement>;
};

export const CampoTexto = ({ carregando, className, ref, ...props }: CampoTextoProps) => (
  <div className="relative">
    <input
      ref={ref}
      aria-busy={carregando || undefined}
      className={cn(classeCampo, carregando && "pr-9", className)}
      {...props}
    />
    {carregando && (
      <IconeCarregando className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-grafite" />
    )}
  </div>
);

// Mascara enquanto digita; o valor devolvido já tem pontuação. Letras e números só nas 12 primeiras
// posições, que é o que o formato alfanumérico do CNPJ permite.
type AreaTextoProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: Ref<HTMLTextAreaElement>;
};

export const AreaTexto = ({ className, ref, rows = 3, ...props }: AreaTextoProps) => (
  <textarea
    ref={ref}
    rows={rows}
    className={cn(classeCampo, "h-auto min-h-24 resize-y py-2", className)}
    {...props}
  />
);

export const CampoCnpj = ({
  value,
  onChange,
  ...props
}: Omit<CampoTextoProps, "value" | "onChange"> & {
  value: string;
  onChange: (valor: string) => void;
}) => (
  <CampoTexto
    inputMode="text"
    autoComplete="off"
    spellCheck={false}
    placeholder="00.000.000/0000-00"
    maxLength={18}
    className="texto-codigo"
    value={value}
    onChange={(e) => onChange(mascararCnpj(e.target.value))}
    {...props}
  />
);

export const Checkbox = ({
  rotulo,
  checked,
  onCheckedChange,
  disabled,
  id,
  ...props
}: {
  rotulo?: ReactNode;
  checked?: boolean | "indeterminate";
  onCheckedChange?: (v: boolean | "indeterminate") => void;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}) => {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <span className="inline-flex min-h-(--controle) items-center gap-2">
      <RCheckbox.Root
        id={cid}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-borda bg-painel text-acao-texto hover:bg-realce data-[state=checked]:border-acao-fundo data-[state=checked]:bg-acao-fundo data-[state=indeterminate]:border-acao-fundo data-[state=indeterminate]:bg-acao-fundo disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:text-grafite"
        {...props}
      >
        <RCheckbox.Indicator>
          {checked === "indeterminate" ? <IconeMenos /> : <IconeVerificar />}
        </RCheckbox.Indicator>
      </RCheckbox.Root>
      {rotulo && (
        <label
          htmlFor={cid}
          className={cn(
            "texto-corpo",
            disabled ? "cursor-not-allowed text-grafite" : "cursor-pointer",
          )}
        >
          {rotulo}
        </label>
      )}
    </span>
  );
};

// Texto contido, sem acento nem caixa, em vez do fuzzy do cmdk: "exemplo 04" não pode trazer o 01.
const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const filtrar = (valor: string, busca: string, palavras?: string[]) => {
  const q = sem(busca.trim());
  const digitos = busca.replace(/\D/g, "");
  const alvo = sem(`${valor} ${(palavras ?? []).join(" ")}`);
  return alvo.includes(q) || (digitos.length >= 3 && alvo.replace(/\D/g, "").includes(digitos))
    ? 1
    : 0;
};

export type Opcao = { valor: string; rotulo: string; detalhe?: string };

const itemMenu =
  "texto-corpo flex min-h-(--controle) cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-1 text-tinta data-[highlighted]:bg-realce data-[selected=true]:bg-realce data-[disabled]:cursor-not-allowed data-[disabled]:text-grafite";

export const Select = ({
  opcoes,
  value,
  onValueChange,
  placeholder = "Escolha uma opção",
  disabled,
  carregando,
  abertoInicial,
  defaultValue,
  id,
  ...props
}: {
  opcoes: Opcao[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  carregando?: boolean;
  abertoInicial?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}) => (
  <RSelect.Root
    value={value}
    defaultValue={defaultValue}
    defaultOpen={abertoInicial}
    onValueChange={onValueChange}
    disabled={disabled || carregando}
  >
    <RSelect.Trigger
      id={id}
      aria-busy={carregando || undefined}
      className={cn(
        classeCampo,
        "flex cursor-pointer items-center justify-between gap-2 text-left data-[placeholder]:text-grafite",
      )}
      {...props}
    >
      <RSelect.Value placeholder={carregando ? "Carregando opções…" : placeholder} />
      <RSelect.Icon>{carregando ? <IconeCarregando /> : <IconeSeta />}</RSelect.Icon>
    </RSelect.Trigger>
    <RSelect.Portal>
      <RSelect.Content
        position="popper"
        sideOffset={4}
        className="z-50 max-h-72 w-(--radix-select-trigger-width) min-w-48 overflow-hidden rounded-md bg-elevada p-1 text-tinta shadow-popover"
      >
        <RSelect.Viewport>
          {opcoes.map((o) => (
            <RSelect.Item key={o.valor} value={o.valor} className={itemMenu}>
              <RSelect.ItemText>{o.rotulo}</RSelect.ItemText>
              <RSelect.ItemIndicator>
                <IconeVerificar />
              </RSelect.ItemIndicator>
            </RSelect.Item>
          ))}
        </RSelect.Viewport>
      </RSelect.Content>
    </RSelect.Portal>
  </RSelect.Root>
);

// Combobox: Popover do Radix com Command do cmdk. Teclas: setas, Enter, Esc; a digitação filtra.
export const Combobox = ({
  opcoes,
  value: controlado,
  defaultValue,
  onValueChange,
  placeholder = "Escolha uma opção",
  buscar = "Buscar",
  vazio = "Nenhum resultado.",
  disabled,
  carregando,
  abertoInicial = false,
  id,
  ...props
}: {
  opcoes: Opcao[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  placeholder?: string;
  buscar?: string;
  vazio?: string;
  disabled?: boolean;
  carregando?: boolean;
  abertoInicial?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}) => {
  const [aberto, setAberto] = useState(abertoInicial);
  const [interno, setInterno] = useState(defaultValue);
  const value = controlado ?? interno;
  const atual = opcoes.find((o) => o.valor === value);
  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={aberto}
          aria-haspopup="listbox"
          disabled={disabled}
          className={cn(
            classeCampo,
            "flex cursor-pointer items-center justify-between gap-2 text-left",
            !atual && "text-grafite",
          )}
          {...props}
        >
          <span className="truncate">{atual?.rotulo ?? placeholder}</span>
          <IconeSeta />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-(--radix-popover-trigger-width) min-w-64 rounded-md bg-elevada p-1 text-tinta shadow-popover"
        >
          <Command label={buscar} filter={filtrar}>
            <div className="relative p-1">
              <IconeBusca className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-grafite" />
              <Command.Input
                placeholder={buscar}
                aria-label={buscar}
                className={cn(classeCampo, "pl-9")}
              />
            </div>
            <Command.List className="max-h-64 overflow-y-auto p-1">
              {carregando && (
                <Command.Loading>
                  <p className="texto-legenda flex items-center gap-2 px-3 py-3 text-grafite">
                    <IconeCarregando />
                    Carregando opções…
                  </p>
                </Command.Loading>
              )}
              {!carregando && (
                <Command.Empty className="texto-legenda px-3 py-3 text-grafite">
                  {vazio}
                </Command.Empty>
              )}
              {!carregando &&
                opcoes.map((o) => (
                  <Command.Item
                    key={o.valor}
                    value={o.valor}
                    keywords={[o.rotulo, o.detalhe ?? ""]}
                    onSelect={() => {
                      setInterno(o.valor);
                      onValueChange?.(o.valor);
                      setAberto(false);
                    }}
                    className={itemMenu}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">{o.rotulo}</span>
                      {o.detalhe && <span className="texto-codigo text-grafite">{o.detalhe}</span>}
                    </span>
                    {o.valor === value && <IconeVerificar />}
                  </Command.Item>
                ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
