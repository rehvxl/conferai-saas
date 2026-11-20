import type { AbaDaArea } from "./tipos";

export const abaItens: AbaDaArea = {
  ordem: 20,
  href: "/itens",
  rotulo: "Itens",
  chave: "itens",
  contagem: ({ totalItens }) => totalItens,
};
