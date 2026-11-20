import type { PaletaDaArea } from "./tipos";

export const paletaConta: PaletaDaArea = {
  destinos: [
    {
      ordem: 80,
      id: "conta",
      rotulo: "Conta e Plano",
      atalho: "g c",
      ajuda: "Ir para Conta e Plano",
      href: () => "/conta/plano",
    },
  ],
};
