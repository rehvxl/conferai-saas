// Manifesto dos protótipos das ondas 1 a 3 (issues #15, #17 e #18): cada tela com a rota real, os ids de exemplo e os
// estados que `?simular=` mostra. O índice `/prototipos` e os testes de acessibilidade e de teclado
// leem este arquivo, então tela nova entra aqui uma vez e passa a ser conferida.
import { telasDaOnda3 } from "./rotas-onda3";
import { telasOnda4 } from "./rotas-onda4";

export type TelaPrototipada = {
  id: string;
  titulo: string;
  rota: string;
  // Estados simulados; "completo" é a rota sem `simular`.
  estados: string[];
  // Ligada à API real (sem `?simular=`): precisa do backend, então os testes de protótipo (sem backend) a
  // pulam e o e2e (`playwright.e2e.config.ts`) a confere contra a API com Postgres e carga inicial.
  comApi?: true;
  grupo:
    | "Acesso"
    | "Empresas atendidas"
    | "Itens e Classificação"
    | "Simulação"
    | "Tabelas e Versões"
    | "Avisos"
    | "Conta e Plano"
    | "Administração"
    | "Transição da reforma"
    | "Simulador público"
    | "Auditoria"
    | "Desenvolvedores";
};

const E = "/empresas/e_7k2m9q";
const regioes = ["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"];
const lerERepetir = ["completo", "carregando", "erro", "desatualizadas"];

export const telas: TelaPrototipada[] = [
  {
    id: "A1",
    titulo: "Cadastro",
    rota: "/cadastro",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A2",
    titulo: "Termos após o Google",
    rota: "/cadastro/termos",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3",
    titulo: "Confirmar e-mail",
    rota: "/confirmar-email",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3v",
    titulo: "Confirmar e-mail, link válido",
    rota: "/confirmar-email?token=valido",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3i",
    titulo: "Confirmar e-mail, link inválido",
    rota: "/confirmar-email?token=expirado",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A4",
    titulo: "Entrar",
    rota: "/entrar",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A4g",
    titulo: "Entrar, Google sem e-mail verificado",
    rota: "/entrar?error=account_not_linked",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A5",
    titulo: "Recuperar senha",
    rota: "/recuperar-senha",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A6",
    titulo: "Redefinir senha",
    rota: "/redefinir-senha?token=valido",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A6i",
    titulo: "Redefinir senha, link inválido",
    rota: "/redefinir-senha",
    estados: ["completo"],
    grupo: "Acesso",
  },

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

  {
    id: "I1",
    titulo: "Itens, lista",
    rota: `${E}/itens`,
    estados: [...regioes, "gasto-ia", "tarefa"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I1p",
    titulo: "Itens, com painel do Item",
    rota: `${E}/itens?item=i_7k2045`,
    estados: ["completo", "limite", "gasto-ia", "desatualizadas"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I2",
    titulo: "Item sugerida, página inteira",
    rota: `${E}/itens/i_7k2045`,
    estados: [...lerERepetir, "limite", "gasto-ia", "erro-ia"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I2b",
    titulo: "Item confirmada, afetada por nova Versão",
    rota: `${E}/itens/i_7k2001`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I2c",
    titulo: "Item sugerida, a revisar",
    rota: `${E}/itens/i_7k2039`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I2d",
    titulo: "Item sem Classificação",
    rota: `${E}/itens/i_7k2053`,
    estados: ["completo", "limite", "gasto-ia", "erro-ia"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I3",
    titulo: "Novo Item",
    rota: `${E}/itens/novo`,
    estados: ["completo"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I4",
    titulo: "Importar planilha",
    rota: `${E}/itens/importar`,
    estados: ["completo", "erro", "carregando"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I5",
    titulo: "Resultado da importação",
    rota: `${E}/itens/importar/imp_4k7m2`,
    estados: ["completo", "carregando", "vazio", "erro", "limite"],
    grupo: "Itens e Classificação",
  },
  {
    id: "I6",
    titulo: "Classificação avulsa",
    rota: "/classificacao",
    estados: ["completo", "carregando", "erro", "limite", "gasto-ia", "desatualizadas"],
    grupo: "Itens e Classificação",
  },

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

  {
    id: "T1",
    titulo: "Consulta de tabelas",
    rota: "/tabelas",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T2",
    titulo: "Tabela cClassTrib",
    rota: "/tabelas/cclasstrib",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T2b",
    titulo: "Tabela, consulta por data",
    rota: "/tabelas/cclasstrib?em=2026-11-15",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T2c",
    titulo: "Tabela, data fora do intervalo",
    rota: "/tabelas/cclasstrib?em=2026-01-15",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T3",
    titulo: "Detalhe de um código",
    rota: "/tabelas/cclasstrib/200003",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T4",
    titulo: "Versões das tabelas",
    rota: "/tabelas/versoes",
    estados: ["completo"],
    comApi: true,
    grupo: "Tabelas e Versões",
  },
  {
    id: "T5",
    titulo: "Comparar Versões",
    rota: "/tabelas/versoes/comparar?de=T-0042&para=T-0043",
    estados: ["completo", "carregando", "vazio", "erro", "limite", "desatualizadas"],
    grupo: "Tabelas e Versões",
  },
  {
    id: "T6",
    titulo: "Impacto de uma Versão",
    rota: "/tabelas/versoes/T-0043/impacto",
    estados: ["completo", "carregando", "vazio", "erro", "desatualizadas"],
    grupo: "Tabelas e Versões",
  },

  {
    id: "N1",
    titulo: "Central de avisos",
    rota: "/avisos",
    estados: ["completo", "carregando", "vazio", "erro", "limite"],
    grupo: "Avisos",
  },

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

  {
    id: "R1",
    titulo: "Transição de uma Simulação",
    rota: `${E}/simulacoes/s_0005?visao=transicao`,
    estados: ["completo", "carregando", "erro", "desatualizadas"],
    grupo: "Transição da reforma",
  },
  {
    id: "R1b",
    titulo: "Transição, sem carga atual informada",
    rota: `${E}/simulacoes/s_0001?visao=transicao`,
    estados: ["completo"],
    grupo: "Transição da reforma",
  },
  {
    id: "R1c",
    titulo: "Transição, Simulação de Versão anterior",
    rota: `${E}/simulacoes/s_0003?visao=transicao`,
    estados: ["completo"],
    grupo: "Transição da reforma",
  },
  {
    id: "R1r",
    titulo: "Relatório da transição, prévia do PDF",
    rota: `${E}/simulacoes/s_0005/relatorio`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Transição da reforma",
  },
  {
    id: "R2",
    titulo: "Transição, Cenários",
    rota: `${E}/transicao`,
    estados: regioes,
    grupo: "Transição da reforma",
  },
  {
    id: "R3",
    titulo: "Cenário",
    rota: `${E}/transicao/cenarios/c_0002`,
    estados: ["completo", "carregando", "erro-motor", "limite", "desatualizadas"],
    grupo: "Transição da reforma",
  },
  {
    id: "R3b",
    titulo: "Novo Cenário, sem Itens",
    rota: `${E}/transicao/cenarios/novo`,
    estados: ["completo", "limite"],
    grupo: "Transição da reforma",
  },
  {
    id: "R3c",
    titulo: "Cenário com Itens sugeridos",
    rota: `${E}/transicao/cenarios/c_0004`,
    estados: ["completo"],
    grupo: "Transição da reforma",
  },
  {
    id: "R4",
    titulo: "Comparar três Cenários",
    rota: `${E}/transicao/comparar?ids=c_0002,c_0003,c_0004`,
    estados: ["completo", "carregando", "vazio", "erro", "desatualizadas"],
    grupo: "Transição da reforma",
  },
  {
    id: "R4b",
    titulo: "Comparar dois Cenários",
    rota: `${E}/transicao/comparar?ids=c_0002,c_0001`,
    estados: ["completo"],
    grupo: "Transição da reforma",
  },
  {
    id: "R4r",
    titulo: "Relatório da comparação, prévia do PDF",
    rota: `${E}/transicao/comparar/relatorio?ids=c_0002,c_0003,c_0004`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Transição da reforma",
  },
  {
    id: "R5",
    titulo: "Projeção da Empresa atendida",
    rota: `${E}/transicao/projecao`,
    estados: ["completo", "carregando", "vazio", "erro", "desatualizadas"],
    grupo: "Transição da reforma",
  },
  {
    id: "R5b",
    titulo: "Projeção, Empresa sem catálogo",
    rota: "/empresas/e_1y9z3k/transicao/projecao",
    estados: ["completo"],
    grupo: "Transição da reforma",
  },
  {
    id: "R5r",
    titulo: "Relatório da Projeção, prévia do PDF",
    rota: `${E}/transicao/projecao/relatorio`,
    estados: ["completo", "carregando", "erro"],
    grupo: "Transição da reforma",
  },

  {
    id: "P6",
    titulo: "Simulador público",
    rota: "/simulador",
    estados: ["completo", "resultado", "carregando", "erro-motor", "limite"],
    grupo: "Simulador público",
  },
  ...telasOnda4,
];

telas.push(...telasDaOnda3);

export const urlDoEstado = (rota: string, estado: string) =>
  estado === "completo" ? rota : `${rota}${rota.includes("?") ? "&" : "?"}simular=${estado}`;
