// Espaçamento, raios, sombras, movimento e densidade.

// Múltiplos de 4 px. Chaves são os números usados em p-4, gap-2 etc.
export const espaco = {
  "0": 0,
  "0.5": 2,
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "8": 32,
  "10": 40,
  "12": 48,
  "16": 64,
} as const;

// Cantos em esquadro, como a moldura do Carimbo: raios pequenos; "pleno" só para indicadores.
export const raios = { nenhum: 0, sm: 2, md: 4, lg: 8, pleno: 9999 } as const;

// Plano por padrão: estrutura é borda e preenchimento. Sombra só em camadas que flutuam
// (menu, popover, diálogo), com deslocamento e desfoque. No escuro a sombra quase não aparece;
// quem separa é a superfície "elevada".
export const sombras = {
  claro: {
    popover: "0 6px 16px -4px rgb(35 30 26 / 0.22), 0 1px 3px rgb(35 30 26 / 0.14)",
    dialogo: "0 16px 40px -8px rgb(35 30 26 / 0.3), 0 2px 6px rgb(35 30 26 / 0.16)",
  },
  escuro: {
    popover: "0 6px 16px -4px rgb(0 0 0 / 0.55), 0 1px 3px rgb(0 0 0 / 0.4)",
    dialogo: "0 16px 40px -8px rgb(0 0 0 / 0.65), 0 2px 6px rgb(0 0 0 / 0.45)",
  },
} as const;

// Foco aparece sem transição. Com prefers-reduced-motion: reduce as durações caem para ~0
// (0,01 ms, para os eventos de transição continuarem disparando).
export const movimento = {
  duracao: { rapida: 100, base: 160, lenta: 280 },
  easing: {
    saida: "cubic-bezier(0.16, 1, 0.3, 1)",
    padrao: "cubic-bezier(0.4, 0, 0.2, 1)",
  },
  duracaoReduzida: 0.01,
} as const;

// Densidade do painel (px). Padrão de 36 px por linha, o alto da faixa de 32 a 36 px da arquitetura
// de informação (seção 6) e conservador para um público com mais de 10 anos de profissão;
// "confortavel" é a opção das Preferências (C5). Alvo mínimo WCAG 2.5.8: 24 px.
export const densidade = {
  padrao: { linha: 36, controle: 36, celulaX: 12, celulaY: 6 },
  confortavel: { linha: 44, controle: 44, celulaX: 16, celulaY: 10 },
} as const;

export type Densidade = keyof typeof densidade;

export const alvoMinimo = 24;
