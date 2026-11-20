// Telas do protótipo da área "Desenvolvedores". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasDesenvolvedores: TelaPrototipada[] = [
  {
    id: "P7",
    titulo: "Documentação da API, visão geral",
    rota: "/desenvolvedores",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P7b",
    titulo: "Documentação da API, referência",
    rota: "/desenvolvedores/referencia",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8",
    titulo: "Sandbox, casos de referência",
    rota: "/desenvolvedores/sandbox",
    estados: ["completo", "sem-chave", "carregando", "erro"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8b",
    titulo: "Sandbox, gerar grupos XML",
    rota: "/desenvolvedores/sandbox?aba=gerar",
    estados: ["completo"],
    grupo: "Desenvolvedores",
  },
  {
    id: "P8c",
    titulo: "Sandbox, verificar XML",
    rota: "/desenvolvedores/sandbox?aba=verificar",
    estados: ["completo", "xml-conforme", "xml-divergente", "xml-invalido"],
    grupo: "Desenvolvedores",
  },
];
