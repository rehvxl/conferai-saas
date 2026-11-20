import type { PaletaDaArea } from "./tipos";

export const paletaAvisos: PaletaDaArea = {
  destinos: [
    {
      ordem: 70,
      id: "avisos",
      rotulo: "Avisos",
      atalho: "g n",
      ajuda: "Ir para Avisos",
      href: () => "/avisos",
    },
  ],
};
