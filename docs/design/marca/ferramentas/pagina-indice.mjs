// Parte do gerador da marca (ver gerar.mjs).

import { tabelaContraste } from "./blocos.mjs";
import { CSS_BASE, stamp, tokensDe } from "./css.mjs";
import { colisoes, naoVerificado, opcoes } from "./opcoes.mjs";
import { inline } from "./svg.mjs";
import { aspas, hex } from "./util.mjs";

export function paginaVerificacao() {
  const o1 = opcoes[0];
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Marca Conferai, colisões e verificação</title>
<meta name="description" content="Colisões visuais e de nome das três opções de marca do Conferai e o que não foi possível verificar.">
<link rel="icon" type="image/svg+xml" href="remissao/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${o1.fontesUrl}">
<style>
${stamp()}
:root { ${tokensDe(o1)} }
${CSS_BASE}
</style>
</head>
<body>
<header class="topo"><div class="miolo">
  <nav aria-label="Navegação da apresentação"><a href="index.html">Comparar as três opções</a>${opcoes.map((x) => `<a href="${x.slug}/index.html">Opção ${x.numero} ${x.nome}</a>`).join("")}</nav>
  <h1>Colisões e verificação</h1>
  <p>O que foi comparado, com o que, em 19/11/2026, e o que ficou de fora. Não é parecer jurídico.</p>
</div></header>
<main class="miolo">
<section aria-labelledby="col"><h2 id="col">Colisões visuais e de nome</h2>
  <ul class="lista-seca">${colisoes.map(([n, d]) => `<li><b>${n}.</b> ${aspas(d)}</li>`).join("")}</ul></section>
<section aria-labelledby="nv"><h2 id="nv">O que não foi possível verificar</h2>
  <ul>${naoVerificado.map((r) => `<li>${aspas(r)}</li>`).join("")}</ul></section>
</main>
</body>
</html>
`;
}

export function paginaIndice() {
  const o1 = opcoes[0];
  const todasFontes = opcoes.map((o) => `<link rel="stylesheet" href="${o.fontesUrl}">`).join("\n");
  const tokens = opcoes
    .map(
      (o) =>
        `/* ${o.slug} */ ${Object.entries(o.paleta.claro)
          .map(([k, v]) => `--${o.slug}-${k}: ${v};`)
          .join(" ")} ${Object.entries(o.paleta.escuro)
          .map(([k, v]) => `--${o.slug}-e-${k}: ${v};`)
          .join(
            " ",
          )} --${o.slug}-i-fundo: ${o.icone.claro.fundo}; --${o.slug}-i-sobre: ${o.icone.claro.sobre}; --${o.slug}-i-destaque: ${o.icone.claro.destaque}; --${o.slug}-ie-fundo: ${o.icone.escuro.fundo}; --${o.slug}-ie-sobre: ${o.icone.escuro.sobre}; --${o.slug}-ie-destaque: ${o.icone.escuro.destaque}; --${o.slug}-f-titulo: "${o.familias.titulo}", Georgia, serif; --${o.slug}-f-ui: "${o.familias.ui}", system-ui, sans-serif; --${o.slug}-f-mono: "${o.familias.mono}", ui-monospace, monospace;`,
    )
    .join("\n  ");
  const escopos = opcoes
    .map((o) => {
      const pre = o.slug;
      const ks = [
        "papel",
        "superficie",
        "tinta",
        "grafite",
        "borda",
        "destaque",
        "nota",
        "carimbo",
      ];
      return `.op-${pre} { ${ks.map((k) => `--${k}: var(--${pre}-${k}); --e-${k}: var(--${pre}-e-${k});`).join(" ")} --i-fundo: var(--${pre}-i-fundo); --i-sobre: var(--${pre}-i-sobre); --i-destaque: var(--${pre}-i-destaque); --ie-fundo: var(--${pre}-ie-fundo); --ie-sobre: var(--${pre}-ie-sobre); --ie-destaque: var(--${pre}-ie-destaque); --f-titulo: var(--${pre}-f-titulo); --f-ui: var(--${pre}-f-ui); --f-mono: var(--${pre}-f-mono); font-family: var(--f-ui); }`;
    })
    .join("\n");
  const contrastes = opcoes.map((o) => ({ o, c: tabelaContraste(o) }));
  const linhaCmp = (rot, fn) =>
    `<tr><th scope="row">${rot}</th>${opcoes.map((o) => `<td>${fn(o)}</td>`).join("")}</tr>`;
  const bloco = (o) => `<article class="op op-${o.slug}" aria-labelledby="t-${o.slug}">
    <h2 id="t-${o.slug}" style="color:var(--tinta);font-family:var(--f-titulo)"><a href="${o.slug}/index.html" style="color:inherit">Opção ${o.numero}, ${o.nome}</a></h2>
    <p>${aspas(o.conceito)}</p>
    <p class="status">${o.status}</p>
    <div class="par"><div class="painel">${inline(o, "logotipo.svg", "logo-g")}</div><div class="painel escuro">${inline(o, "logotipo.svg", "logo-g")}</div></div>
    <div class="par-s">
      <div class="painel">${inline(o, "simbolo.svg", "simb-m")}</div>
      <div class="painel escuro">${inline(o, "simbolo.svg", "simb-m")}</div>
      <div class="painel"><span class="ios ic">${inline(o, "icone-app.svg")}</span></div>
      <div class="painel escuro"><span class="ios ic">${inline(o, "icone-app.svg")}</span></div>
      <div class="painel"><span>${inline(o, "favicon.svg", "fav16", 'role="img" aria-label="Favicon 16 px"')}</span><span>${inline(o, "favicon.svg", "fav32", 'role="img" aria-label="Favicon 32 px"')}</span></div>
      <div class="painel escuro"><span>${inline(o, "favicon.svg", "fav16", 'role="img" aria-label="Favicon 16 px"')}</span><span>${inline(o, "favicon.svg", "fav32", 'role="img" aria-label="Favicon 32 px"')}</span></div>
    </div>
  </article>`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Marca Conferai, comparativo das três opções</title>
<meta name="description" content="Comparativo das três opções de marca do Conferai (issue #11), todas no território Nota de rodapé.">
<link rel="icon" type="image/svg+xml" href="remissao/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${todasFontes}
<style>
${stamp()}
:root { ${tokensDe(o1)}
  ${tokens} }
${CSS_BASE}
.op { padding: 2.5rem 0; border-bottom: 1px solid var(--borda); color: var(--tinta); }
.op h2 a { text-decoration-thickness: 1px; }
.par { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem; margin-bottom: 1rem; }
.par-s { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1rem; }
.par-s .painel { padding: 1rem; gap: 0.75rem; }
.simb-m { width: 5rem; height: 5rem; }
.op .ios { width: 5rem; height: 5rem; }
.escuro .logo-g { filter: none; }
${escopos}
@media (max-width: 52rem) { .par, .par-s { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
</style>
</head>
<body>
<header class="topo"><div class="miolo">
  <nav aria-label="Navegação da apresentação">${opcoes.map((x) => `<a href="${x.slug}/index.html">Opção ${x.numero} ${x.nome}</a>`).join("")}<a href="verificacao.html">Colisões e o que não foi verificado</a></nav>
  <div class="heroi">
    <div><h1>Marca do Conferai, três opções</h1><p>Issue #11. As três partem do território Nota de rodapé (issue #9). Decisão de 2026-11-19: o Douglas aprovou a Opção 2, Carimbo; Remissão e Razão ficam arquivadas.</p></div>
    <div class="empilha">${opcoes.map((o) => `<div class="painel op-${o.slug}">${inline(o, "logotipo.svg", "logo-g", `role="img" aria-label="Conferai, opção ${o.numero}"`)}</div>`).join("")}</div>
  </div>
</div></header>
<main class="miolo">
${opcoes.map(bloco).join("\n")}

<section aria-labelledby="cmp">
  <h2 id="cmp">Comparação</h2>
  <div class="rolagem"><table>
    <thead><tr><th scope="col">Critério</th>${opcoes.map((o) => `<th scope="col">${o.numero}. ${o.nome}</th>`).join("")}</tr></thead>
    <tbody>
    ${linhaCmp("Letras do logotipo", (o) => ({ remissao: "Contornos da Newsreader (OFL), espaçamento ajustado à mão", carimbo: "Geometria própria, traço único de ponta reta", razao: "Geometria própria, oito células monoespaçadas com serifas retas" })[o.slug])}
    ${linhaCmp("Símbolo", (o) => ({ remissao: "c em serifa com o filete de rodapé", carimbo: "c de traço único dentro de moldura dupla de carimbo", razao: "bloco verde com c mono e duplo traço de total" })[o.slug])}
    ${linhaCmp("Cor de marca", (o) => `<span class="mono">${hex(o.paleta.claro.destaque)}</span> no claro, <span class="mono">${hex(o.paleta.escuro.destaque)}</span> no escuro`)}
    ${linhaCmp("Fontes (título, interface, código)", (o) => `${o.familias.titulo}, ${o.familias.ui}, ${o.familias.mono}`)}
    ${linhaCmp("Contraste AA (pares testados)", (o) => {
      const c = contrastes.find((x) => x.o === o).c;
      return c.falhas === 0 ? `todos os ${c.total} passam` : `${c.falhas} de ${c.total} falham`;
    })}
    ${linhaCmp("Leitura em 16 px", (o) => ({ remissao: "c grosso e filete: legível, mas o c fica pequeno", carimbo: "moldura e c: o c quase some; a moldura carrega o reconhecimento", razao: "bloco com c e duplo traço: o c lê, o duplo traço vira uma faixa" })[o.slug])}
    ${linhaCmp("Aderência à direção A", (o) => ({ remissao: "a mais literal: documento e nota de rodapé", carimbo: "carimbo e cartório; mais gráfica que literária", razao: "livro-razão; mais próxima da ferramenta (C) que do documento" })[o.slug])}
    ${linhaCmp("Risco principal", (o) => aspas(o.riscos[0]))}
    </tbody>
  </table></div>
</section>

<section aria-labelledby="col">
  <h2 id="col">Colisões e o que não foi verificado</h2>
  <p>Comparei o Confer, a Contabilizei, a Contabilizaí e os símbolos dos 14 concorrentes da pesquisa. Uma versão da Opção 2 foi descartada por colidir com o anel do Confer. A busca figurativa no INPI não foi feita. Detalhes em <a href="verificacao.html">verificacao.html</a>.</p>
</section>

<section aria-labelledby="lei">
  <h2 id="lei">Decisão</h2>
  <p>O Douglas escolheu a Opção 2, Carimbo, em 2026-11-19. Remissão e Razão ficam arquivadas como alternativas descartadas. Pendências levadas à issue #12: a cor de divergência precisa ser distinta do tijolo da marca (duas candidatas na <a href="carimbo/passagem-issue-12.md">nota de passagem</a>) e a busca figurativa no INPI continua aberta.</p>
</section>
</main>
</body>
</html>
`;
}
