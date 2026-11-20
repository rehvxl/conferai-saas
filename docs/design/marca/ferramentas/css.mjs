// Parte do gerador da marca (ver gerar.mjs).
// ---------- CSS ----------
export const tokensDe = (o) => {
  const c = o.paleta.claro,
    e = o.paleta.escuro,
    ic = o.icone;
  const bloco = (pre, p) =>
    Object.entries(p)
      .map(([k, v]) => `--${pre}${k}: ${v};`)
      .join(" ");
  return `${bloco("", c)} ${bloco("e-", e)}
  --i-fundo: ${ic.claro.fundo}; --i-sobre: ${ic.claro.sobre}; --i-destaque: ${ic.claro.destaque};
  --ie-fundo: ${ic.escuro.fundo}; --ie-sobre: ${ic.escuro.sobre}; --ie-destaque: ${ic.escuro.destaque};
  --f-titulo: "${o.familias.titulo}", Georgia, serif; --f-ui: "${o.familias.ui}", system-ui, sans-serif; --f-mono: "${o.familias.mono}", ui-monospace, monospace;`;
};

export const CSS_BASE = `
:root { --texto-1: 1rem; --texto-0: 0.875rem; --texto-2: 1.125rem; --texto-3: 1.35rem; --texto-4: 1.7rem; --texto-5: 2.4rem; --medida: 62ch; --largura: 72rem; }
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { color-scheme: light; }
body { margin: 0; background: var(--papel); color: var(--tinta); font: 400 var(--texto-1)/1.55 var(--f-ui); }
.escuro { --papel: var(--e-papel); --superficie: var(--e-superficie); --tinta: var(--e-tinta); --grafite: var(--e-grafite); --borda: var(--e-borda); --destaque: var(--e-destaque); --nota: var(--e-nota); --carimbo: var(--e-carimbo); --i-fundo: var(--ie-fundo); --i-sobre: var(--ie-sobre); --i-destaque: var(--ie-destaque); color-scheme: dark; }
a { color: var(--nota); text-underline-offset: 0.2em; }
a:focus-visible, button:focus-visible { outline: 3px solid var(--nota); outline-offset: 3px; }
h1, h2, h3 { font-family: var(--f-titulo); font-weight: 600; line-height: 1.15; margin: 0; overflow-wrap: break-word; min-width: 0; text-wrap: balance; }
h1 { font-size: var(--texto-5); } h2 { font-size: var(--texto-4); } h3 { font-size: var(--texto-2); font-family: var(--f-ui); font-weight: 600; margin: 0.5rem 0 0.75rem; }
p { margin: 0 0 0.9em; max-width: var(--medida); }
ul, ol { margin: 0; padding-left: 1.2em; max-width: var(--medida); } li { margin-bottom: 0.5em; }
code { white-space: nowrap; }
code, .mono { font-family: var(--f-mono); font-size: 0.92em; font-variant-numeric: tabular-nums; }
.miolo { max-width: var(--largura); margin: 0 auto; padding: 0 1rem; }
.topo { padding: 2.5rem 0 1.5rem; border-bottom: 1px solid var(--borda); }
.topo p { font-size: var(--texto-2); color: var(--grafite); }
.topo nav { display: flex; gap: 1.5rem; flex-wrap: wrap; font-size: var(--texto-0); margin-bottom: 1.5rem; }
section { padding: 4.5rem 0; border-bottom: 1px solid var(--borda); }
.heroi { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 2.5rem; align-items: center; min-height: 82dvh; padding: 1rem 0 2rem; }
.hero-painel { min-height: 20rem; padding: 2.5rem; }
.empilha { display: grid; gap: 1rem; }
.dois-col { max-width: none; columns: 2; column-gap: 2.5rem; } .dois-col li { break-inside: avoid; }
.status { font-weight: 600; color: var(--tinta); }
.rodape { padding-top: 2rem; padding-bottom: 3rem; color: var(--grafite); font-size: var(--texto-0); }
.aplic.quatro { grid-template-columns: repeat(3, minmax(0, 1fr)); }
a:active, .cab .entrar:active { opacity: 0.7; }
section > h2 { margin-bottom: 1rem; }
.duas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 2rem; }
.painel { background: var(--papel); color: var(--tinta); border: 1px solid var(--borda); padding: 1.5rem; display: flex; align-items: center; justify-content: center; min-width: 0; }
.painel.sup { background: var(--superficie); }
:where(body, .escuro, .painel, .palco, .cab) { --marca-tinta: var(--tinta); --marca-destaque: var(--destaque); --marca-sobre: var(--papel); --marca-fundo: var(--destaque); }
.mono-pos { --marca-tinta: var(--tinta); --marca-destaque: var(--tinta); --marca-fundo: var(--tinta); --marca-sobre: var(--papel); }
.mono-neg { background: var(--tinta); color: var(--papel); --marca-tinta: var(--papel); --marca-destaque: var(--papel); --marca-fundo: var(--papel); --marca-sobre: var(--tinta); }
.ic { --marca-fundo: var(--i-fundo); --marca-sobre: var(--i-sobre); --marca-destaque: var(--i-destaque); --marca-tinta: var(--i-sobre); }
.ic.mono-pos { --marca-fundo: var(--tinta); --marca-sobre: var(--papel); --marca-destaque: var(--papel); }
.ic.mono-neg { --marca-fundo: var(--papel); --marca-sobre: var(--tinta); --marca-destaque: var(--tinta); }
.logo-g { width: min(100%, 30rem); height: auto; }
.logo-m { height: 2.2rem; width: auto; }
.simb-g { width: 9rem; height: 9rem; }
.empilha .painel { padding: 1.5rem 2rem; justify-content: flex-start; }
.empilha .logo-g { width: min(100%, 24rem); }
.construcao { width: 100%; height: auto; max-height: 14rem; }
.guia { stroke: var(--nota); vector-effect: non-scaling-stroke; stroke-width: 1; stroke-dasharray: 4 3; }
.guia-rotulo { fill: var(--grafite); font-family: var(--f-ui); }
.aplic { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
.aplic figure { margin: 0; display: grid; grid-template-rows: 1fr auto; border: 1px solid var(--borda); min-width: 0; }
.aplic figure.larga { grid-column: 1 / -1; }
.aplic figure.meia { grid-column: span 2; }
.aplic .palco { background: var(--papel); color: var(--tinta); padding: 1.25rem; display: flex; align-items: center; justify-content: center; gap: 1.5rem; flex-wrap: wrap; min-height: 9rem; }
.aplic .palco.fino { padding: 0; min-height: 0; align-items: stretch; }
.aplic .palco.mono-neg { background: var(--tinta); color: var(--papel); }
.aplic figcaption { padding: 0.6rem 0.9rem; font-size: var(--texto-0); color: var(--grafite); background: var(--superficie); border-top: 1px solid var(--borda); }
.fav16 { width: 16px; height: 16px; } .fav32 { width: 32px; height: 32px; }
.ampl { image-rendering: pixelated; }
.ampl16 { width: 128px; height: 128px; } .ampl32 { width: 256px; height: 256px; }
.ios { width: 5.5rem; height: 5.5rem; border-radius: 22.37%; overflow: hidden; flex: none; box-shadow: 0 0 0 1px var(--borda); }
.droid-c { width: 5.5rem; height: 5.5rem; border-radius: 50%; overflow: hidden; flex: none; box-shadow: 0 0 0 1px var(--borda); }
.droid-q { width: 5.5rem; height: 5.5rem; border-radius: 28%; overflow: hidden; flex: none; box-shadow: 0 0 0 1px var(--borda); }
.ios svg, .droid-c svg, .droid-q svg { display: block; width: 100%; height: 100%; }
.cab { width: 100%; display: flex; align-items: center; gap: 2rem; padding: 0.9rem 1.25rem; border-bottom: 1px solid var(--borda); background: var(--papel); }
.cab .menu { display: flex; gap: 1.5rem; font-size: var(--texto-0); color: var(--grafite); margin-left: auto; flex-wrap: wrap; }
.cab .entrar { border: 1px solid var(--tinta); padding: 0.3rem 0.8rem; color: var(--tinta); font-size: var(--texto-0); }
.cabeca { width: 100%; display: grid; gap: 0; }
.amostras { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 0.75rem; }
.amostra { border: 1px solid var(--borda); min-width: 0; }
.amostra .cor { height: 3.2rem; border-bottom: 1px solid var(--borda); }
.amostra div:last-child { padding: 0.5rem 0.6rem; font-size: var(--texto-0); }
.amostra b { display: block; font-weight: 600; }
.c-papel { background: var(--papel); } .c-superficie { background: var(--superficie); } .c-tinta { background: var(--tinta); } .c-grafite { background: var(--grafite); } .c-borda { background: var(--borda); } .c-destaque { background: var(--destaque); } .c-nota { background: var(--nota); } .c-carimbo { background: var(--carimbo); }
.tema { padding: 2.5rem 1.25rem 1.25rem; background: var(--papel); color: var(--tinta); border: 1px solid var(--borda); min-width: 0; }
.tema h3 { margin-bottom: 0.5rem; }
table { border-collapse: collapse; width: 100%; font-size: var(--texto-0); }
th, td { text-align: left; padding: 0.45rem 0.6rem; border-bottom: 1px solid var(--borda); vertical-align: top; }
th { font-weight: 600; color: var(--grafite); }
td.num, th.num { text-align: right; font-family: var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ok { color: var(--tinta); font-weight: 600; } .falha { color: var(--carimbo); font-weight: 600; }
.rolagem { overflow-x: auto; }
.tipo-titulo { font-family: var(--f-titulo); font-size: var(--texto-4); font-weight: 600; line-height: 1.2; margin-bottom: 0.4rem; }
.tipo-ui { font-family: var(--f-ui); }
.tipo-mono { font-family: var(--f-mono); font-variant-numeric: tabular-nums; }
.tipo-linha { padding: 1rem 0; border-bottom: 1px solid var(--borda); }
.tipo-linha:last-child { border-bottom: 0; }
.tipo-nome { font-size: var(--texto-0); color: var(--grafite); margin-bottom: 0.3rem; }
.lista-seca { list-style: none; padding: 0; } .lista-seca li { border-top: 1px solid var(--borda); padding: 0.7rem 0; margin: 0; max-width: none; }
@media (max-width: 64rem) { .aplic { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 36rem) { .aplic { grid-template-columns: minmax(0, 1fr); } .aplic figure.meia { grid-column: 1 / -1; } }
@media (max-width: 52rem) { .dois-col { columns: 1; } .heroi, .aplic.quatro { grid-template-columns: minmax(0, 1fr); } .duas { grid-template-columns: minmax(0, 1fr); } h1 { font-size: var(--texto-4); } .cab { flex-wrap: wrap; gap: 0.75rem; } .cab .menu { margin-left: 0; } }
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto; } }
`;

export const stamp = (
  extra = "",
) => `/* Hallmark · checked: 2026-11-19 · genre: editorial (inferred)
 * floor: ver relatório da PR · fixed: ver relatório da PR · structural: ver relatório da PR
 * built: the project · v2.0.0 */
/* Hallmark · pre-emit critique: P3 H3 E3 S3 R3 V3 · weakest: S, página de especificação de marca, não de produto; conflitos com o Hallmark registrados na PR */${extra}`;
