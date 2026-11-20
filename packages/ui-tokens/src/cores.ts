// Fonte única das cores. Valores da marca Carimbo (docs/design/marca/carimbo/passagem-issue-12.md);
// os demais (realce, elevada, divisor, estados) foram derivados na issue #12 e passam em contraste
// no teste (test/contraste.test.ts). Papéis semânticos: ver DESIGN.md.

export type Estado = { texto: string; fundo: string };

export type Cores = {
  // superfícies
  papel: string; // fundo da página
  painel: string; // painéis, tabelas, campos
  realce: string; // linha em hover ou selecionada
  elevada: string; // menus, popovers, diálogos
  // texto
  tinta: string; // texto principal
  grafite: string; // texto secundário, placeholder
  // linhas
  borda: string; // contorno de controle: 3:1 sobre as quatro superfícies
  divisor: string; // filete decorativo entre linhas; nunca delimita um controle sozinho
  foco: string; // anel de foco: 3:1 sobre as quatro superfícies
  // marca
  marca: string; // tijolo: só ponto do i, carimbo e acentos não interativos; nunca ação nem erro
  nota: string; // base legal e links
  // ação primária: tinta escura no claro, tinta clara no escuro (decisão do Douglas, #12)
  acao: { fundo: string; texto: string };
  // estados da Classificação e da conferência: sempre com ícone e rótulo, nunca só cor
  estado: { sugerida: Estado; aRevisar: Estado; confirmada: Estado; divergente: Estado };
  // papéis genéricos que apontam para os mesmos valores dos estados
  erro: Estado;
  aviso: Estado;
  sucesso: Estado;
};

const montar = (c: Omit<Cores, "erro" | "aviso" | "sucesso">): Cores => ({
  ...c,
  erro: c.estado.divergente,
  aviso: c.estado.aRevisar,
  sucesso: c.estado.confirmada,
});

export const cores: { claro: Cores; escuro: Cores } = {
  claro: montar({
    papel: "#f6f2e9",
    painel: "#ece6d9",
    realce: "#e2dbcc",
    elevada: "#fbf9f3",
    tinta: "#231e1a",
    grafite: "#5b524a",
    borda: "#857b71",
    divisor: "#d6cebf",
    foco: "#2f4b62",
    marca: "#b1361a",
    nota: "#2f4b62",
    acao: { fundo: "#231e1a", texto: "#f6f2e9" },
    estado: {
      sugerida: { texto: "#2f4b62", fundo: "#dfe7ee" },
      aRevisar: { texto: "#7a4a00", fundo: "#f3e2b8" },
      confirmada: { texto: "#25633a", fundo: "#dcebd8" },
      // magenta (decidido): #8a1c6e. Alternativa descartada, carmim: #9b1042 sobre #f6dde5.
      divergente: { texto: "#8a1c6e", fundo: "#f3dcec" },
    },
  }),
  escuro: montar({
    papel: "#1b1714",
    painel: "#26211d",
    realce: "#2e2823",
    elevada: "#2b2520",
    tinta: "#f0e9dc",
    grafite: "#b2a89b",
    borda: "#7a7065",
    divisor: "#3d352e",
    foco: "#8fb3cf",
    marca: "#f08a6c",
    nota: "#8fb3cf",
    acao: { fundo: "#f0e9dc", texto: "#1b1714" },
    estado: {
      sugerida: { texto: "#8fb3cf", fundo: "#1f2c38" },
      aRevisar: { texto: "#e8b95a", fundo: "#33290f" },
      confirmada: { texto: "#8fd19e", fundo: "#1c2e22" },
      // magenta (decidido): #f0a0d8. Alternativa descartada, carmim: #ff9dba sobre #3d1a27.
      divergente: { texto: "#f0a0d8", fundo: "#3b1a3a" },
    },
  }),
};

// Ícone de app (arte de 1024, sem cantos): fica fora dos temas porque não segue o tema do sistema.
export const iconeApp = {
  claro: { fundo: "#231e1a", sobre: "#f6f2e9", moldura: "#e0542f" },
  escuro: { fundo: "#0f0c0a", sobre: "#f0e9dc", moldura: "#f08a6c" },
};
