// Telas do protótipo da área "Conta e Plano". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasContaEPlano: TelaPrototipada[] = [
  {
    id: "C1",
    titulo: "Conta",
    rota: "/conta",
    estados: ["completo"],
    grupo: "Conta e Plano",
  },
  {
    id: "C2",
    titulo: "Plano e uso",
    rota: "/conta/plano",
    estados: [
      "completo",
      "gratuito",
      "limite",
      "gratuito-acima-do-limite",
      "processando",
      "checkout-cancelado",
      "pagamento-pendente",
      "pro-cancelado",
      "conta-de-teste",
      "carregando",
      "erro",
    ],
    grupo: "Conta e Plano",
  },
  {
    id: "C3",
    titulo: "Dados e privacidade",
    rota: "/conta/dados",
    estados: ["completo", "carregando", "erro"],
    grupo: "Conta e Plano",
  },
  {
    id: "C4",
    titulo: "Excluir Conta",
    rota: "/conta/dados/excluir",
    estados: ["completo", "gratuito", "carregando", "erro"],
    grupo: "Conta e Plano",
  },
  {
    id: "C5",
    titulo: "Preferências",
    rota: "/conta/preferencias",
    estados: ["completo"],
    grupo: "Conta e Plano",
  },
  {
    id: "C6",
    titulo: "Chaves de API e consumo",
    rota: "/conta/chaves-api",
    estados: ["completo", "vazio", "sem-plano", "limite", "carregando", "erro"],
    grupo: "Conta e Plano",
  },
];
