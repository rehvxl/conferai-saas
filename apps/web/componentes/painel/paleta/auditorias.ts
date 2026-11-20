import { daEmpresa, type PaletaDaArea } from "./tipos";

export const paletaAuditorias: PaletaDaArea = {
  destinos: [
    {
      ordem: 40,
      id: "auditorias",
      rotulo: "Auditorias",
      atalho: "g a",
      ajuda: "Ir para Auditorias da Empresa ativa",
      href: daEmpresa("auditorias"),
    },
  ],
  acoes: [
    {
      ordem: 50,
      id: "nova-auditoria",
      rotulo: "Nova Auditoria",
      href: daEmpresa("auditorias/nova"),
    },
  ],
};
