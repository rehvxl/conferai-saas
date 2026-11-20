import type { Cores } from "./cores";
import { cores } from "./cores";

const lin = (v: number) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminancia = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};

// Razão de contraste WCAG 2.x entre duas cores #rrggbb.
export const razao = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

export type Par = {
  id: string;
  fg: string; // caminho em Cores, ex.: "estado.sugerida.texto"
  bg: string;
  minimo: number; // 4,5 texto; 3 componente, foco e gráfico
  tipo: "texto" | "componente" | "foco" | "grafico";
};

const caminho = (c: Cores, p: string): string => {
  const v = p.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], c);
  if (typeof v !== "string") throw new Error(`Token inexistente: ${p}`);
  return v;
};

const superficies = ["papel", "painel", "realce", "elevada"];
const estados = ["sugerida", "aRevisar", "confirmada", "divergente"];
const nomes: Record<string, string> = {
  "estado.sugerida.texto": "estado sugerida, texto",
  "estado.aRevisar.texto": "estado a revisar, texto",
  "estado.confirmada.texto": "estado confirmada, texto",
  "estado.divergente.texto": "estado divergente, texto",
};
const rotulo = (fg: string) => nomes[fg] ?? fg;

export const pares: Par[] = [
  ...superficies.flatMap((bg) =>
    ["tinta", "grafite", "nota", ...estados.map((s) => `estado.${s}.texto`)].map(
      (fg): Par => ({ id: `${rotulo(fg)} sobre ${bg}`, fg, bg, minimo: 4.5, tipo: "texto" }),
    ),
  ),
  ...estados.map(
    (s): Par => ({
      id: `${rotulo(`estado.${s}.texto`)} sobre o próprio fundo`,
      fg: `estado.${s}.texto`,
      bg: `estado.${s}.fundo`,
      minimo: 4.5,
      tipo: "texto",
    }),
  ),
  {
    id: "ação primária: texto sobre fundo",
    fg: "acao.texto",
    bg: "acao.fundo",
    minimo: 4.5,
    tipo: "texto",
  },
  ...superficies.map(
    (bg): Par => ({ id: `borda sobre ${bg}`, fg: "borda", bg, minimo: 3, tipo: "componente" }),
  ),
  ...superficies.map(
    (bg): Par => ({ id: `foco sobre ${bg}`, fg: "foco", bg, minimo: 3, tipo: "foco" }),
  ),
  { id: "ação primária sobre papel", fg: "acao.fundo", bg: "papel", minimo: 3, tipo: "componente" },
  { id: "marca sobre papel", fg: "marca", bg: "papel", minimo: 3, tipo: "grafico" },
  { id: "marca sobre painel", fg: "marca", bg: "painel", minimo: 3, tipo: "grafico" },
];

export type Resultado = Par & { fgHex: string; bgHex: string; razao: number; ok: boolean };

export const verificar = (tema: "claro" | "escuro"): Resultado[] =>
  pares.map((p) => {
    const fgHex = caminho(cores[tema], p.fg);
    const bgHex = caminho(cores[tema], p.bg);
    const r = razao(fgHex, bgHex);
    return { ...p, fgHex, bgHex, razao: r, ok: r >= p.minimo };
  });
