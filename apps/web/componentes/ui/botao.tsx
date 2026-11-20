import { Slot } from "radix-ui";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "./cn";
import { IconeCarregando } from "./icones";

// Um primário por tela (The One Ink Rule). `acao.fundo` já é a tinta, então não há degrau mais escuro
// para o hover: ele vai a `grafite` e o ativo volta à tinta. Fantasma é o terciário do DESIGN.md: texto em `nota`,
// sublinhado. Desabilitado usa borda tracejada e texto em `grafite`, nunca só opacidade.
const variantes = {
  primario:
    "bg-acao-fundo text-acao-texto border border-acao-fundo hover:bg-grafite hover:border-grafite active:bg-acao-fundo active:border-acao-fundo",
  secundario: "border border-borda text-tinta hover:bg-realce active:bg-divisor",
  destrutivo:
    "bg-erro-texto text-papel border border-erro-texto hover:bg-erro-fundo hover:text-erro-texto active:bg-realce active:text-erro-texto",
  fantasma:
    "border border-transparent text-nota underline underline-offset-2 hover:bg-realce active:bg-divisor",
} as const;

const tamanhos = {
  normal: "min-w-(--controle) px-4",
  icone: "w-(--controle) px-0",
} as const;

export type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: keyof typeof variantes;
  tamanho?: keyof typeof tamanhos;
  carregando?: boolean;
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export const Botao = ({
  variante = "secundario",
  tamanho = "normal",
  carregando = false,
  asChild = false,
  className,
  children,
  disabled,
  onClick,
  type = "button",
  ref,
  ...props
}: BotaoProps) => {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      disabled={disabled}
      aria-busy={carregando || undefined}
      // Carregando mantém o foco no botão e ignora o clique; `disabled` o tiraria do teclado.
      onClick={carregando ? (e) => e.preventDefault() : onClick}
      className={cn(
        "texto-rotulo inline-flex h-(--controle) shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-sm transition-colors duration-100",
        tamanhos[tamanho],
        variantes[variante],
        "disabled:cursor-not-allowed disabled:border-dashed disabled:border-borda disabled:bg-transparent disabled:text-grafite disabled:no-underline disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    >
      {/* Slot exige um único filho: com `asChild` o ícone de carregando não cabe. */}
      {asChild ? (
        children
      ) : (
        <>
          {carregando && <IconeCarregando />}
          {children}
        </>
      )}
    </Comp>
  );
};
