// Telas do protótipo da área "Avisos". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasAvisos: TelaPrototipada[] = [
  {
    id: "N1",
    titulo: "Central de avisos",
    rota: "/avisos",
    estados: ["completo", "carregando", "vazio", "erro", "limite"],
    grupo: "Avisos",
  },
];
