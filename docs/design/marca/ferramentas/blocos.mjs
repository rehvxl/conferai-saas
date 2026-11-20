// Parte do gerador da marca (ver gerar.mjs).
import { razao } from "./contraste.mjs";
import { fmt, hex } from "./util.mjs";

// ---------- contraste ----------
export function linhasContraste(o) {
  const out = [];
  for (const tema of ["claro", "escuro"]) {
    const p = o.paleta[tema];
    const par = (rot, a, b, min, tipo) => {
      const r = razao(p[a], p[b]);
      out.push({ tema, rot, a: p[a], b: p[b], r, min, tipo, ok: r >= min });
    };
    par("Texto principal sobre o papel", "tinta", "papel", 4.5, "texto");
    par("Texto principal sobre a superfície", "tinta", "superficie", 4.5, "texto");
    par("Texto secundário sobre o papel", "grafite", "papel", 4.5, "texto");
    par("Texto secundário sobre a superfície", "grafite", "superficie", 4.5, "texto");
    par("Base legal e links sobre o papel", "nota", "papel", 4.5, "texto");
    par("Base legal e links sobre a superfície", "nota", "superficie", 4.5, "texto");
    par("Divergência (carimbo) sobre o papel", "carimbo", "papel", 4.5, "texto");
    par("Divergência (carimbo) sobre a superfície", "carimbo", "superficie", 4.5, "texto");
    par("Destaque da marca sobre o papel", "destaque", "papel", 3, "gráfico");
    par("Borda de campo sobre o papel", "borda", "papel", 3, "componente");
    par("Borda de campo sobre a superfície", "borda", "superficie", 3, "componente");
    const i = o.icone[tema];
    const r1 = razao(i.sobre, i.fundo),
      r2 = razao(i.destaque, i.fundo);
    out.push({
      tema,
      rot: "Ícone: símbolo sobre o fundo",
      a: i.sobre,
      b: i.fundo,
      r: r1,
      min: 3,
      tipo: "gráfico",
      ok: r1 >= 3,
    });
    out.push({
      tema,
      rot: "Ícone: destaque sobre o fundo",
      a: i.destaque,
      b: i.fundo,
      r: r2,
      min: 3,
      tipo: "gráfico",
      ok: r2 >= 3,
    });
  }
  return out;
}

export function paleta(o) {
  const nomes = [
    ["papel", "Papel", "fundo da página"],
    ["superficie", "Superfície", "painéis e tabelas"],
    ["tinta", "Tinta", "texto principal"],
    ["grafite", "Grafite", "texto secundário"],
    ["borda", "Borda", "campos e divisórias"],
    ["destaque", "Destaque", o.usoDestaque || "marca e ação"],
    ["nota", "Nota", "base legal e links"],
    ["carimbo", "Carimbo", o.usoCarimbo || "só divergência"],
  ];
  const bloco = (tema) =>
    `<div class="tema ${tema === "escuro" ? "escuro" : ""}"><h3>Tema ${tema}</h3><div class="amostras">${nomes.map(([k, n, uso]) => `<div class="amostra"><div class="cor c-${k}"></div><div><b>${n}</b><span class="mono">${hex(o.paleta[tema][k])}</span><br>${uso}</div></div>`).join("")}</div></div>`;
  return `<div class="duas">${bloco("claro")}${bloco("escuro")}</div>`;
}
export function tabelaContraste(o) {
  const l = linhasContraste(o);
  const tab = (tema) =>
    `<div class="rolagem"><table><thead><tr><th>Tema ${tema}: par testado</th><th class="num">Razão (mínimo)</th><th>Resultado</th></tr></thead><tbody>${l
      .filter((x) => x.tema === tema)
      .map(
        (x) =>
          `<tr><td>${x.rot}<br><span class="mono">${hex(x.a)} sobre ${hex(x.b)}</span></td><td class="num">${fmt(x.r)}:1 (${String(x.min).replace(".", ",")}:1)</td><td class="${x.ok ? "ok" : "falha"}">${x.ok ? "passa" : "falha"}</td></tr>`,
      )
      .join("")}</tbody></table></div>`;
  const falhas = l.filter((x) => !x.ok).length;
  return {
    falhas,
    total: l.length,
    html: `<div class="duas">${tab("claro")}${tab("escuro")}</div>`,
  };
}
export function tipografia(o) {
  const f = o.familias;
  return `<div class="duas"><div>
  <div class="tipo-linha"><div class="tipo-nome">Títulos e marca nos documentos: ${f.titulo}</div><div class="tipo-titulo">Classificação sugerida, base legal e Versão das tabelas</div><div class="tipo-titulo" style="font-size:var(--texto-2);font-weight:400">ÇÃO ção ão õe ê á é í ó ú à ü ª º</div></div>
  <div class="tipo-linha"><div class="tipo-nome">Interface: ${f.ui}</div><p class="tipo-ui">Toda Classificação mostra a base legal e a Versão das tabelas que a gerou. Quem confirma é você, e a data fica registrada.</p><p class="tipo-ui" style="font-weight:600">Confirmar Classificação; Reabrir; Exportar para o cliente</p></div>
  <div class="tipo-linha"><div class="tipo-nome">Códigos e números: ${f.mono}</div><p class="tipo-mono">NCM 0000.00.00; cClassTrib 000000<br>1ª Versão, 2º trimestre, R$ 1.234,56</p><div class="rolagem"><table class="tipo-mono"><thead><tr><th>Item (amostra de forma)</th><th class="num">Base</th><th class="num">Alíquota</th></tr></thead><tbody><tr><td>Linha A</td><td class="num">12.003,00</td><td class="num">0,00</td></tr><tr><td>Linha B</td><td class="num">98,70</td><td class="num">12,50</td></tr><tr><td>Linha C</td><td class="num">1.234,56</td><td class="num">100,00</td></tr></tbody></table></div></div>
  </div><div>
  <table><thead><tr><th>Papel</th><th>Família</th><th>Licença</th></tr></thead><tbody>
  <tr><td>Títulos, marca em documentos</td><td>${f.titulo}</td><td>SIL OFL 1.1 (Google Fonts)</td></tr>
  <tr><td>Interface e texto corrido</td><td>${f.ui}</td><td>SIL OFL 1.1 (Google Fonts)</td></tr>
  <tr><td>Códigos, números, tabelas</td><td>${f.mono}</td><td>SIL OFL 1.1 (Google Fonts)</td></tr></tbody></table>
  <p style="margin-top:1rem">Suporte a português: as três famílias são servidas com os subconjuntos latin e latin-ext, que cobrem acentos, ç, ª e º; a linha de teste ao lado usa todos. As amostras acima carregam do Google Fonts; sem rede, o navegador cai nas fontes do sistema e a página ainda lê.</p>
  <p>Algarismos tabulares: a amostra usa <code>font-variant-numeric: tabular-nums</code>, alinhada à direita, como manda o CODING_STANDARDS.md.</p>
  </div></div>`;
}
