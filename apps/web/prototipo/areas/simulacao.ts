// Telas do protótipo da área "Simulação". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import { E, regioes, type TelaPrototipada } from "./comuns";

export const telasSimulacao: TelaPrototipada[] = [
  { id: "S1", titulo: "Simulações", rota: `${E}/simulacoes`, estados: regioes, grupo: "Simulação" },
  {
    id: "S2",
    titulo: "Nova Simulação",
    rota: `${E}/simulacoes/nova`,
    estados: [...regioes, "erro-motor"],
    grupo: "Simulação",
  },
  {
    id: "S2b",
    titulo: "Nova Simulação, com Item sugerido",
    rota: `${E}/simulacoes/nova?item=i_7k2045`,
    estados: ["completo"],
    grupo: "Simulação",
  },
  {
    id: "S3",
    titulo: "Simulação avulsa",
    rota: "/simulacao",
    estados: ["completo", "carregando", "erro", "limite", "desatualizadas", "erro-motor"],
    grupo: "Simulação",
  },
  {
    id: "S4",
    titulo: "Resultado da Simulação",
    rota: `${E}/simulacoes/s_0005`,
    estados: ["completo", "carregando", "erro", "desatualizadas"],
    grupo: "Simulação",
  },
  {
    id: "S4b",
    titulo: "Resultado, memória de cálculo",
    rota: `${E}/simulacoes/s_0005?visao=memoria`,
    estados: ["completo"],
    grupo: "Simulação",
  },
  {
    id: "S4c",
    titulo: "Resultado, Versão desatualizada",
    rota: `${E}/simulacoes/s_0003`,
    estados: ["completo"],
    grupo: "Simulação",
  },
  {
    id: "S5",
    titulo: "Refazer e comparar",
    rota: `${E}/simulacoes/s_0003/comparar`,
    estados: ["completo", "carregando", "erro", "desatualizadas"],
    grupo: "Simulação",
  },
];
