#!/usr/bin/env node
// Gera, a partir dos SVGs escritos à mão em <opção>/, as variantes (escuro, monocromática), as páginas de
// apresentação de cada opção e o comparativo. Uso: node docs/design/marca/ferramentas/gerar.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { tabelaContraste } from "./blocos.mjs";
import { opcoes } from "./opcoes.mjs";
import { paginaIndice, paginaVerificacao } from "./pagina-indice.mjs";
import { paginaOpcao } from "./pagina-opcao.mjs";
import { escreverVariantes } from "./svg.mjs";
import { RAIZ } from "./util.mjs";

for (const o of opcoes) {
  escreverVariantes(o);
  writeFileSync(join(RAIZ, o.slug, "index.html"), paginaOpcao(o));
}
writeFileSync(join(RAIZ, "index.html"), paginaIndice());
writeFileSync(join(RAIZ, "verificacao.html"), paginaVerificacao());
for (const o of opcoes) {
  const c = tabelaContraste(o);
  console.log(o.slug, `contraste: ${c.total - c.falhas}/${c.total} passam`);
}
