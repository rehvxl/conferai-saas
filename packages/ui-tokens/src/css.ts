import { cores } from "./cores";
import { densidade, espaco, movimento, raios, sombras } from "./escalas";
import { estilosTexto, familias, tamanhos } from "./tipografia";

type Folha = { [k: string]: string | Folha };

export const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

// { estado: { aRevisar: { texto } } } -> [["estado-a-revisar-texto", valor]]
export const achatar = (o: Folha, prefixo = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => {
    const nome = prefixo ? `${prefixo}-${kebab(k)}` : kebab(k);
    return typeof v === "string" ? [[nome, v] as [string, string]] : achatar(v, nome);
  });

const rem = (px: number) => `${px / 16}rem`;
const linhas = (pares: [string, string][], recuo: string) =>
  pares.map(([k, v]) => `${recuo}${k}: ${v};`).join("\n");

export const varsDoTema = (t: "claro" | "escuro") =>
  [...achatar(cores[t], "--cor"), ...achatar(sombras[t], "--sombra")] as [string, string][];

const AVISO =
  "/* Gerado por scripts/gerar.ts a partir de src/. Não edite: rode `pnpm --filter @conferai/ui-tokens gerar`. */";

export const gerarTokensCss = (): string => {
  const base: [string, string][] = [
    ...Object.entries(familias).map(([k, v]) => [`--fonte-${k}`, v] as [string, string]),
    ...Object.entries(tamanhos).map(
      ([k, v]) => [`--tamanho-${k}`, rem(v * 16)] as [string, string],
    ),
    // "0.5" vira "0-5": ponto não é válido em nome de propriedade CSS e o Next recusa o arquivo.
    ...Object.entries(espaco).map(
      ([k, v]) => [`--espaco-${k.replace(".", "-")}`, rem(v)] as [string, string],
    ),
    ...Object.entries(raios).map(([k, v]) => [`--raio-${k}`, `${v}px`] as [string, string]),
    ...Object.entries(movimento.duracao).map(
      ([k, v]) => [`--duracao-${k}`, `${v}ms`] as [string, string],
    ),
    ...Object.entries(movimento.easing).map(([k, v]) => [`--easing-${k}`, v] as [string, string]),
    ...Object.entries(densidade.padrao).map(
      ([k, v]) => [`--${kebab(k)}`, `${v}px`] as [string, string],
    ),
  ];
  const dens = Object.entries(densidade.confortavel).map(
    ([k, v]) => [`--${kebab(k)}`, `${v}px`] as [string, string],
  );
  const reduzido = Object.keys(movimento.duracao).map(
    (k) => [`--duracao-${k}`, `${movimento.duracaoReduzida}ms`] as [string, string],
  );
  return `${AVISO}

/* Tema claro é o padrão; escuro segue o sistema, e data-tema="claro" ou "escuro" força um dos dois
   (também em qualquer elemento, para mostrar os dois temas lado a lado). */
:root,
[data-tema="claro"] {
  color-scheme: light;
${linhas(varsDoTema("claro"), "  ")}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-tema="claro"]) {
    color-scheme: dark;
${linhas(varsDoTema("escuro"), "    ")}
  }
}

[data-tema="escuro"] {
  color-scheme: dark;
${linhas(varsDoTema("escuro"), "  ")}
}

:root {
${linhas(base, "  ")}
}

[data-densidade="confortavel"] {
${linhas(dens, "  ")}
}

@media (prefers-reduced-motion: reduce) {
  :root {
${linhas(reduzido, "    ")}
  }

  *,
  *::before,
  *::after {
    animation-duration: ${movimento.duracaoReduzida}ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: ${movimento.duracaoReduzida}ms !important;
    scroll-behavior: auto !important;
  }
}

/* Superfícies do navegador que nenhum tema desenha por padrão. */
html {
  font-family: var(--fonte-ui);
  line-height: 1.55;
  font-optical-sizing: auto;
  accent-color: var(--cor-acao-fundo);
  caret-color: var(--cor-tinta);
  scrollbar-color: var(--cor-borda) var(--cor-papel);
}

html,
[data-tema] {
  background-color: var(--cor-papel);
  color: var(--cor-tinta);
}

/* clip, não hidden: não cria contêiner de rolagem e preserva position: sticky. */
html,
body {
  overflow-x: clip;
}

h1,
h2,
h3,
h4 {
  text-wrap: balance;
  overflow-wrap: break-word;
}

p {
  text-wrap: pretty;
}

::selection {
  background-color: var(--cor-nota);
  color: var(--cor-papel);
}

:focus-visible {
  outline: 2px solid var(--cor-foco);
  outline-offset: 2px;
  transition: none;
}
`;
};

const nomeCor = (k: string) => k.replace(/^--cor-/, "");

export const gerarTailwindCss = (): string => {
  const cs = achatar(cores.claro, "--cor").map(([k]) => `  --color-${nomeCor(k)}: var(${k});`);
  const sombra = Object.keys(sombras.claro).map((k) => `  --shadow-${k}: var(--sombra-${k});`);
  const raio = Object.keys(raios).map((k) => `  --radius-${k}: var(--raio-${k});`);
  const texto = Object.keys(tamanhos).map((k) => `  --text-${k}: var(--tamanho-${k});`);
  const ease = Object.keys(movimento.easing).map((k) => `  --ease-${k}: var(--easing-${k});`);
  const fontes = Object.keys(familias).map((k) => `  --font-${k}: var(--fonte-${k});`);
  const utilitarios = Object.entries(estilosTexto)
    .map(
      ([nome, s]) => `@utility texto-${kebab(nome)} {
  font-family: var(--fonte-${s.familia});
  font-size: var(--tamanho-${s.tamanho});
  font-weight: ${s.peso};
  line-height: ${s.entrelinha};
  letter-spacing: ${s.tracking};${s.tabular ? "\n  font-variant-numeric: tabular-nums;" : ""}
}`,
    )
    .join("\n\n");
  return `${AVISO}
/* Tema do Tailwind v4: apaga a paleta, as fontes, os raios e as sombras padrão e aponta tudo para
   as variáveis de tokens.css (que trocam com o tema). Importe depois de "tailwindcss" e de tokens.css. */

@theme inline {
  --color-*: initial;
${cs.join("\n")}

  --font-*: initial;
${fontes.join("\n")}
  --font-sans: var(--fonte-ui);
  --default-font-family: var(--fonte-ui);
  --default-mono-font-family: var(--fonte-mono);

  --text-*: initial;
${texto.join("\n")}

  --radius-*: initial;
${raio.join("\n")}

  --shadow-*: initial;
${sombra.join("\n")}

  --ease-*: initial;
${ease.join("\n")}
  --default-transition-duration: var(--duracao-base);
  --default-transition-timing-function: var(--easing-padrao);
}

@theme {
  --spacing: 0.25rem;
}

${utilitarios}
`;
};
