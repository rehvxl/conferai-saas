"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { montarUrl, type Params } from "../../prototipo/params";

// Busca e filtros vivem na URL e substituem a entrada do histórico (5.1, regra 4): Voltar sai da tela,
// não percorre cada tecla. O texto digitado é local e a URL muda depois de uma pausa.
// `naoGravar` diz quando o texto não pode ir à URL (ex.: CNPJ): a busca fica no estado da tela e a URL só
// perde o termo anterior.
export const useBuscaNaUrl = (
  base: string,
  params: Params,
  chave = "q",
  naoGravar?: (texto: string) => boolean,
) => {
  const router = useRouter();
  const inicial = (Array.isArray(params[chave]) ? params[chave]?.[0] : params[chave]) ?? "";
  const [texto, setTexto] = useState(inicial);
  const primeira = useRef(true);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const espera = setTimeout(
      () =>
        router.replace(
          montarUrl(base, paramsRef.current, {
            [chave]: naoGravar?.(texto) ? undefined : texto || undefined,
            pagina: undefined,
          }),
        ),
      300,
    );
    return () => clearTimeout(espera);
  }, [texto, base, chave, router, naoGravar]);
  return [texto, setTexto] as const;
};
