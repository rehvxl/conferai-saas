# Revisão cruzada dos tokens (issue #12)

O `DESIGN.md` e o pacote `ui-tokens` são do Impeccable (`document` e `extract`); a revisão é do Hallmark (ADR 0006), com `sloplint.mjs` (estático) sobre os arquivos do web e do pacote (`apps/web/app`, `apps/web/catalogo`, `packages/ui-tokens/*.css`) e `sloplint.mjs --render --scope app --url` nas seis histórias "Tokens" do Ladle (320, 375, 414, 1024 e 1280 px). **Limite:** quem construiu é quem revisou; não é uma revisão independente. O tier de render usa o esquema claro; o escuro foi conferido por captura e pelo script de contraste, não pelo `sloplint`.

## Aceitos e corrigidos

| # | Achado | Correção |
|---|---|---|
| 1 | FAIL 34 (render): rolagem horizontal a 320 e 375 px em Cores, Densidade e Bloco de rastreabilidade (scrollWidth 337 a 387) | `minmax(0, 1fr)` nas grades e `min-w-0` nos itens; sem mudar os tokens |
| 2 | FAIL 34 (estático): sem `overflow-x: clip` em `html` e `body` | Adicionado em `tokens.css` (`clip`, não `hidden`, para preservar `position: sticky`) |
| 3 | REFLEX 71: título de seção mais perto do que precede do que do que encabeça | Mais espaço acima (64 px) do que abaixo (12 px) |
| 4 | WARN F26: título terminando em palavra solta a 375 px | `text-wrap: balance` em `h1` a `h4` e `pretty` em `p`, na base de `tokens.css` |

## Recusados

| # | Achado | Por que recusado |
|---|---|---|
| 1 | FAIL 20: carimbo do Hallmark na primeira linha do CSS | O Conferai não é construção do Hallmark; mesmo caso do C1 da arquitetura de informação. |
| 2 | FAIL 26a: "sem `:focus-visible`" em `tokens.stories.tsx` | Falso positivo por arquivo: `:focus-visible` com 2 px, instantâneo, em `tokens.css`, para todo elemento. O catálogo só tem um botão de demonstração. |
| 3 | REFLEX 26b: sem `:active` nem `:disabled` | Não há controle real no catálogo. Os estados de botão e campo estão no `DESIGN.md` e nascem no Ladle na etapa de componentes base. |

## Conflitos e decisões

Decididas pelo orquestrador, por delegação do Douglas, na aprovação do PR #73.

| # | Conflito | Decisão |
|---|---|---|
| 1 | Craft floor do Impeccable pede raio de cartão de 12 a 16 px; a direção aprovada (A e C, moldura do Carimbo) é de cantos em esquadro | **Sugestão do Impeccable recusada** por contrariar a direção A aprovada. Prevalece a direção: raios pequenos, de 0 a 8 px. Registrado em Shapes. |
| 2 | Impeccable marca o papel quente como `cream-palette` | **Papel quente mantido**: é o papel aprovado da direção A (PR #68). |
| 3 | O render do Hallmark roda só no esquema claro | Sem decisão necessária; limite registrado: o escuro foi conferido por captura e por contraste. |

## O que o Hallmark não cobre aqui

Gates de página (hero, 80 palavras por tela, contêiner a 1920 px) valem para landing e preços, não para o catálogo de tokens; o escopo usado foi `app`.
