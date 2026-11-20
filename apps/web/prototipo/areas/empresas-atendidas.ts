// Telas do protótipo da área "Empresas atendidas". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import { E, regioes, type TelaPrototipada } from "./comuns";

export const telasEmpresasAtendidas: TelaPrototipada[] = [
  {
    id: "E1",
    titulo: "Empresas atendidas",
    rota: "/empresas",
    estados: regioes,
    grupo: "Empresas atendidas",
  },
  {
    id: "E2",
    titulo: "Nova Empresa atendida",
    rota: "/empresas/nova",
    estados: ["completo", "limite", "erro"],
    grupo: "Empresas atendidas",
  },
  {
    id: "E3",
    titulo: "Visão geral",
    rota: E,
    estados: ["completo", "carregando", "vazio", "erro", "desatualizadas"],
    grupo: "Empresas atendidas",
  },
  {
    id: "E3b",
    titulo: "Visão geral, Empresa sem Itens",
    rota: "/empresas/e_1y9z3k",
    estados: ["completo"],
    grupo: "Empresas atendidas",
  },
  {
    id: "E4",
    titulo: "Dados da Empresa",
    rota: `${E}/dados`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Empresas atendidas",
  },
];
