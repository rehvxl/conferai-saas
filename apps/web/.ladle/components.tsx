import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "@fontsource-variable/literata/opsz.css";
import type { GlobalProvider } from "@ladle/react";
import { useEffect } from "react";
import "../app/globals.css";

// O tema do Ladle (claro, escuro, automático) vira o data-tema dos tokens; automático segue o sistema.
export const Provider: GlobalProvider = ({ children, globalState }) => {
  useEffect(() => {
    const raiz = document.documentElement;
    if (globalState.theme === "light") raiz.dataset.tema = "claro";
    else if (globalState.theme === "dark") raiz.dataset.tema = "escuro";
    else delete raiz.dataset.tema;
  }, [globalState.theme]);
  return <div className="min-h-dvh bg-papel text-tinta">{children}</div>;
};
