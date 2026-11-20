import type { PaletaDaArea } from "./tipos";

export const paletaEmpresas: PaletaDaArea = {
  destinos: [
    {
      ordem: 10,
      id: "empresas",
      rotulo: "Empresas atendidas",
      atalho: "g e",
      ajuda: "Ir para Empresas atendidas",
      href: () => "/empresas",
    },
  ],
  acoes: [
    {
      ordem: 10,
      id: "nova-empresa",
      rotulo: "Nova Empresa atendida",
      href: () => "/empresas/nova",
    },
  ],
};
