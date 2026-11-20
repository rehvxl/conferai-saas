import type { InputHTMLAttributes, Ref } from "react";
import { classeCampo } from "./campo";
import { cn } from "./cn";

// Escolha de arquivo nativa (teclado e leitor de tela de graça), no estilo de campo do sistema.
export const CampoArquivo = ({
  className,
  ref,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { ref?: Ref<HTMLInputElement> }) => (
  <input
    ref={ref}
    type="file"
    className={cn(
      classeCampo,
      "cursor-pointer py-1.5 file:mr-3 file:cursor-pointer file:rounded-sm file:border file:border-borda file:bg-transparent file:px-3 file:texto-rotulo file:text-tinta",
      className,
    )}
    {...props}
  />
);
