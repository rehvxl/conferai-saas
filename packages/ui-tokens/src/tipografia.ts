// Fontes: Literata (títulos), Atkinson Hyperlegible Next (interface), JetBrains Mono (números e
// códigos). Todas SIL OFL 1.1, carregadas por @fontsource-variable no web.
export const familias = {
  titulo: '"Literata Variable", Georgia, "Times New Roman", serif',
  ui: '"Atkinson Hyperlegible Next Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
} as const;

export type Familia = keyof typeof familias;

// Escala em rem (base 16 px): 14, 16, 18, 21,6, 27,2 e 38,4 px. Nada abaixo de 14 px em texto
// de leitura e nunca abaixo de 12 px (docs/design/marca/carimbo/passagem-issue-12.md, seção 1).
export const tamanhos = {
  sm: 0.875,
  base: 1,
  lg: 1.125,
  xl: 1.35,
  "2xl": 1.7,
  "3xl": 2.4,
} as const;

export type Tamanho = keyof typeof tamanhos;

export type EstiloTexto = {
  familia: Familia;
  tamanho: Tamanho;
  peso: number;
  entrelinha: number;
  tracking: string; // nunca abaixo de -0.02em; sem caixa alta espaçada
  tabular: boolean; // font-variant-numeric: tabular-nums
};

const e = (
  familia: Familia,
  tamanho: Tamanho,
  peso: number,
  entrelinha: number,
  tabular = false,
  tracking = "0em",
): EstiloTexto => ({ familia, tamanho, peso, entrelinha, tracking, tabular });

export const estilosTexto = {
  display: e("titulo", "3xl", 600, 1.15, false, "-0.01em"),
  tituloPagina: e("titulo", "2xl", 600, 1.2, false, "-0.01em"),
  tituloSecao: e("titulo", "xl", 600, 1.25),
  tituloBloco: e("ui", "lg", 600, 1.3),
  corpo: e("ui", "base", 400, 1.55),
  rotulo: e("ui", "sm", 500, 1.4),
  legenda: e("ui", "sm", 400, 1.45),
  tabela: e("ui", "sm", 400, 1.4),
  numero: e("mono", "sm", 400, 1.4, true),
  codigo: e("mono", "sm", 400, 1.5, true),
  numeroGrande: e("mono", "xl", 500, 1.2, true),
} as const satisfies Record<string, EstiloTexto>;

export type NomeEstiloTexto = keyof typeof estilosTexto;

// Medida de leitura para texto corrido (ajuda, documentos).
export const medidaLeitura = "72ch";
