# @conferai/ui-tokens

Fonte única de cor, tipografia, espaçamento, raio, sombra, movimento e densidade, em tema claro e escuro. Sem dependências de runtime. Regras de uso: `DESIGN.md` na raiz.

- `src/`: os tokens em TypeScript. Edite aqui.
- `tokens.css` e `tailwind.css`: **gerados** por `pnpm --filter @conferai/ui-tokens gerar` e conferidos pelo teste. Web: `@import "tailwindcss"; @import "@conferai/ui-tokens/tokens.css"; @import "@conferai/ui-tokens/tailwind.css";`.
- `@conferai/ui-tokens/nativewind`: objeto pronto para o `tailwind.config` e `vars()` do NativeWind (app, onda 4; exercitado no protótipo `apps/app`).
- `pnpm --filter @conferai/ui-tokens test`: contraste WCAG 2.2 AA de todos os pares nos dois temas, decisões do Douglas e CSS em dia.
- Nome de propriedade CSS não pode ter ponto: `--espaco-0.5` derrubava fonte, tamanho e espaço no `ladle build`; o gerador troca o ponto por hífen (`--espaco-0-5`).
