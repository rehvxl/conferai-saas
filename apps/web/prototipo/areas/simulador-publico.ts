// Telas do protótipo da área "Simulador público". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasSimuladorPublico: TelaPrototipada[] = [
  {
    id: "P6",
    titulo: "Simulador público",
    rota: "/simulador",
    estados: ["completo", "resultado", "carregando", "erro-motor", "limite"],
    grupo: "Simulador público",
  },
];
