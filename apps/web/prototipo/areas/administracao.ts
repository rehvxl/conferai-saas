// Telas do protótipo da área "Administração". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasAdministracao: TelaPrototipada[] = [
  {
    id: "AD1",
    titulo: "Contas e Planos",
    rota: "/admin/contas",
    estados: ["completo", "carregando", "erro"],
    grupo: "Administração",
  },
  {
    id: "AD1b",
    titulo: "Contas e Planos, Conta aberta",
    rota: "/admin/contas?conta=c_006",
    estados: ["completo"],
    grupo: "Administração",
  },
  {
    id: "AD2",
    titulo: "Uso e custo de IA",
    rota: "/admin/uso",
    estados: ["completo", "carregando", "vazio", "erro"],
    grupo: "Administração",
  },
];
