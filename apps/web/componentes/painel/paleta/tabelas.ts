import type { PaletaDaArea } from "./tipos";

export const paletaTabelas: PaletaDaArea = {
  destinos: [
    {
      ordem: 50,
      id: "tabelas",
      rotulo: "Tabelas",
      atalho: "g t",
      ajuda: "Ir para Tabelas",
      href: () => "/tabelas",
    },
    {
      ordem: 60,
      id: "versoes",
      rotulo: "Versões das tabelas",
      atalho: "g v",
      ajuda: "Ir para Versões das tabelas",
      href: () => "/tabelas/versoes",
    },
  ],
};
