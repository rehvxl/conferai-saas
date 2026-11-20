# Marca do Conferai

**Marca aprovada: Opção 2, Carimbo** (Douglas, 2026-11-19, issue #11). Letras de traço único com ponta reta, ponto do i em vermelho-tijolo e símbolo "c" em moldura dupla de carimbo.

- `carimbo/`: a marca em uso. SVGs (`logotipo`, `simbolo`, `favicon`, `icone-app`, cada um também em `-escuro`, `-mono` e `-mono-negativo`), página de apresentação e `passagem-issue-12.md`, a nota para o `DESIGN.md` e os tokens (valores finais, mínimos e a restrição da cor de divergência).
- `remissao/` e `razao/`: **arquivadas**, alternativas descartadas. Mantidas só como registro; não usar.
- `index.html`: comparativo das três. `verificacao.html`: colisões e o que não foi verificado.
- `ferramentas/`: `opcoes.mjs` (paleta, texto e testes), `contraste.mjs` (razão WCAG), `gerar.mjs` (ponto de entrada; as partes estão em `svg`, `css`, `blocos`, `pagina-opcao` e `pagina-indice`), `rasterizar.mjs` (prévias de favicon, precisa de puppeteer-core e Chrome) e `extrair-contornos.py` (só a Remissão usou).

Os SVGs são a fonte da forma; `node docs/design/marca/ferramentas/gerar.mjs` regenera as variantes e as páginas a partir deles e de `opcoes.mjs`. Se `favicon.svg` mudar, rode também `rasterizar.mjs`.
