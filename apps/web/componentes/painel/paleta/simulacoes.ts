import { daEmpresa, type PaletaDaArea } from "./tipos";

export const paletaSimulacoes: PaletaDaArea = {
  destinos: [
    {
      ordem: 30,
      id: "simulacoes",
      rotulo: "Simulações",
      atalho: "g s",
      ajuda: "Ir para Simulações da Empresa ativa",
      href: daEmpresa("simulacoes"),
    },
  ],
  acoes: [
    {
      ordem: 40,
      id: "nova-simulacao",
      rotulo: "Nova Simulação",
      href: daEmpresa("simulacoes/nova"),
    },
  ],
};
