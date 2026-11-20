// Parte do gerador da marca (ver gerar.mjs).

import { paleta, tabelaContraste, tipografia } from "./blocos.mjs";
import { CSS_BASE, stamp, tokensDe } from "./css.mjs";
import { opcoes } from "./opcoes.mjs";
import { construcao, inline } from "./svg.mjs";
import { aspas, esc } from "./util.mjs";

export function paginaOpcao(o) {
  const c = tabelaContraste(o);
  const previa = (tam, tema) => `previas/favicon-${tam}-${tema}.png`;
  const cabecalho = `<div class="cabeca"><div class="cab"><span>${inline(o, "logotipo.svg", "logo-m", 'role="img" aria-label="Conferai"')}</span><span class="menu"><span>Como funciona</span><span>Preços</span><span>Documentação</span></span><span class="entrar">Entrar</span></div></div>`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Marca Conferai, opção ${o.numero} ${o.nome}</title>
<meta name="description" content="Opção ${o.numero} da marca do Conferai: ${esc(aspas(o.conceito))}">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${o.fontesUrl}">
<style>
${stamp()}
:root { ${tokensDe(o)} }
${CSS_BASE}
</style>
</head>
<body>
<header class="topo"><div class="miolo">
  <nav aria-label="Navegação da apresentação"><a href="../index.html">Comparar as três opções</a>${opcoes
    .filter((x) => x !== o)
    .map((x) => `<a href="../${x.slug}/index.html">Opção ${x.numero} ${x.nome}</a>`)
    .join("")}<a href="../verificacao.html">Colisões e o que não foi verificado</a></nav>
  <div class="heroi">
    <div><h1>Opção ${o.numero}, ${o.nome}</h1><p>${aspas(o.conceito)} <b class="status">${o.status}</b></p></div>
    <div class="painel hero-painel">${inline(o, "logotipo.svg", "logo-g", 'role="img" aria-label="Conferai"')}</div>
  </div>
</div></header>
<main class="miolo">

<section aria-labelledby="logo">
  <h2 id="logo">Logotipo e símbolo</h2>
  <div class="aplic quatro">
    <div class="painel escuro">${inline(o, "logotipo.svg", "logo-g", 'role="img" aria-label="Conferai, escuro"')}</div>
    <div class="painel">${inline(o, "simbolo.svg", "simb-g")}</div>
    <div class="painel escuro">${inline(o, "simbolo.svg", "simb-g")}</div>
  </div>
  <p style="margin-top:1.5rem">${aspas(o.ai)}</p>
</section>

<section aria-labelledby="rac">
  <h2 id="rac">Racional e grade</h2>
  <div class="duas"><div><h3>Por que esta forma</h3><ul>${o.racional.map((r) => `<li>${aspas(r)}</li>`).join("")}</ul></div>
  <div><div class="painel" style="margin-bottom:1rem">${construcao(o)}</div><h3>Grade</h3><ul>${o.grade.map((r) => `<li>${aspas(r)}</li>`).join("")}</ul></div></div>
</section>

<section aria-labelledby="aplic">
  <h2 id="aplic">Aplicações lado a lado</h2>
  <div class="aplic">
    <figure><div class="palco"><span>${inline(o, "favicon.svg", "fav16", 'role="img" aria-label="Favicon 16 px, claro"')}</span><span>${inline(o, "favicon.svg", "fav32", 'role="img" aria-label="Favicon 32 px, claro"')}</span></div><figcaption>Favicon em 16 e 32 px, tema claro, no tamanho real.</figcaption></figure>
    <figure class="escuro"><div class="palco"><span>${inline(o, "favicon.svg", "fav16", 'role="img" aria-label="Favicon 16 px, escuro"')}</span><span>${inline(o, "favicon.svg", "fav32", 'role="img" aria-label="Favicon 32 px, escuro"')}</span></div><figcaption>Favicon em 16 e 32 px, tema escuro, no tamanho real.</figcaption></figure>
    <figure><div class="palco"><div class="ios ic">${inline(o, "icone-app.svg")}</div><div class="ios ic escuro">${inline(o, "icone-app.svg")}</div></div><figcaption>Ícone de app no iOS (máscara de 22,37%), claro e escuro. Arte de 1024 sem cantos.</figcaption></figure>
    <figure><div class="palco"><div class="droid-c ic">${inline(o, "icone-app.svg")}</div><div class="droid-q ic">${inline(o, "icone-app.svg")}</div></div><figcaption>Ícone adaptável do Android, máscara circular e arredondada; o símbolo cabe em 66% da arte (zona segura).</figcaption></figure>
    <figure class="larga"><div class="palco">${[
      ["16", "claro"],
      ["32", "claro"],
      ["16", "escuro"],
      ["32", "escuro"],
    ]
      .map(
        ([n, tm]) =>
          `<span class="${tm === "escuro" ? "escuro painel" : "painel"}"><img class="ampl ampl${n}" src="${previa(n, tm)}" alt="Favicon ${n} px rasterizado, tema ${tm}, ampliado 8 vezes sem suavização" width="${n * 8}" height="${n * 8}"></span>`,
      )
      .join(
        "",
      )}</div><figcaption>Os mesmos favicons rasterizados em 16 e 32 px e ampliados 8 vezes sem suavização, para ver o pixel (pasta previas, gerada por ferramentas/rasterizar.mjs).</figcaption></figure>
    <figure class="larga"><div class="palco fino">${cabecalho}</div><figcaption>Cabeçalho do web, tema claro, logotipo a 2,2 rem de altura. Itens de menu ilustrativos.</figcaption></figure>
    <figure class="larga escuro"><div class="palco fino">${cabecalho}</div><figcaption>Cabeçalho do web, tema escuro.</figcaption></figure>
    <figure class="meia"><div class="palco mono-pos">${inline(o, "logotipo.svg", "logo-m", 'role="img" aria-label="Conferai, monocromático"')}${inline(o, "simbolo.svg", "logo-m", 'role="img" aria-label="Símbolo monocromático"')}<div class="ios ic mono-pos" style="width:3.5rem;height:3.5rem">${inline(o, "icone-app.svg")}</div></div><figcaption>Monocromático positivo: uma só cor, a da tinta; vale para carimbo, fax e impressão em preto.</figcaption></figure>
    <figure class="meia"><div class="palco mono-neg">${inline(o, "logotipo.svg", "logo-m", 'role="img" aria-label="Conferai, monocromático negativo"')}${inline(o, "simbolo.svg", "logo-m", 'role="img" aria-label="Símbolo monocromático negativo"')}<div class="ios ic mono-neg" style="width:3.5rem;height:3.5rem">${inline(o, "icone-app.svg")}</div></div><figcaption>Monocromático negativo: papel sobre tinta.</figcaption></figure>
  </div>
  <p style="margin-top:1.5rem">Arquivos: <a href="logotipo.svg">logotipo.svg</a>, <a href="simbolo.svg">simbolo.svg</a>, <a href="favicon.svg">favicon.svg</a> e <a href="icone-app.svg">icone-app.svg</a>, cada um também em <code>-escuro</code>, <code>-mono</code> e <code>-mono-negativo</code>.</p>
</section>

<section aria-labelledby="pal">
  <h2 id="pal">Paleta e contraste</h2>
  ${paleta(o)}
  <p style="margin:2rem 0 1rem">Texto exige 4,5:1; gráficos e componentes, 3:1 (WCAG 2.2 AA). Calculado por <code>ferramentas/contraste.mjs</code>. ${c.falhas === 0 ? `Os ${c.total} pares passam.` : `${c.falhas} de ${c.total} pares falham e estão marcados.`} ${o.usoCarimbo ? "O tijolo é a cor da marca e não pode ser a de divergência; essa cor vem da issue #12 (veja a nota de passagem). O estado nunca vai só em cor." : "O carimbo só vale para divergência, nunca sozinho: o estado também vai em ícone e rótulo."}</p>
  ${c.html}
</section>

<section aria-labelledby="tipo">
  <h2 id="tipo">Tipografia</h2>
  ${tipografia(o)}
</section>

<section aria-labelledby="risc">
  <h2 id="risc">Riscos</h2>
  <ul class="dois-col">${o.riscos.map((r) => `<li>${aspas(r)}</li>`).join("")}</ul>
  <p style="margin-top:1.5rem">Colisões visuais e de nome, e o que não foi possível verificar: <a href="../verificacao.html">verificacao.html</a>.</p>
</section>

</main>
<footer class="miolo rodape"><p>Issue #11. ${o.status}</p></footer>
</body>
</html>
`;
}
