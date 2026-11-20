import { daEmpresa, type PaletaDaArea } from "./tipos";

export const paletaItens: PaletaDaArea = {
  destinos: [
    {
      ordem: 20,
      id: "itens",
      rotulo: "Itens",
      atalho: "g i",
      ajuda: "Ir para Itens da Empresa ativa",
      href: daEmpresa("itens"),
    },
  ],
  acoes: [
    { ordem: 20, id: "novo-item", rotulo: "Novo Item", href: daEmpresa("itens/novo") },
    { ordem: 30, id: "importar", rotulo: "Importar planilha", href: daEmpresa("itens/importar") },
  ],
};
