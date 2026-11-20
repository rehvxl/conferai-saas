# Revisão cruzada dos componentes base (issue #14)

Os componentes (`apps/web/componentes/ui`) e as histórias do Ladle (`apps/web/catalogo/componentes`) são do Impeccable (`extract`/`craft` na trilha do ADR 0006); a revisão é dupla, como a issue pede:

- **Impeccable** (`critique` e `audit`): `impeccable detect` sobre `componentes`, `catalogo` e `.ladle` (regex, 36 arquivos) e sobre quatro histórias renderizadas (tabela, botão, campos, painel do Item); depois leitura de `audit.md` (cinco dimensões) e `critique.md` aplicada ao código e às capturas.
- **Hallmark** (`sloplint.mjs` estático sobre `componentes`, `catalogo` e `.ladle/catalogo.css`; `sloplint.mjs --render --scope app --url` nas 39 histórias de `componentes--*`, a 320, 375, 414, 768, 1024, 1280, 1440 e 1920 px, esquema claro).

**Limites:** quem construiu é quem revisou; não é uma revisão independente (mesmo limite da #12). O tier de render do Hallmark roda só no esquema claro; o escuro é coberto pelo axe, pelo contraste dos tokens e pela regressão visual. O `impeccable detect` por URL não rodou nas 39 histórias, só em quatro, e o estático é por regex (subcontagem declarada pela ferramenta). Nenhuma das duas ferramentas substitui a aprovação do Douglas.

## Defeito encontrado nos tokens (corrigido neste PR)

O `ladle build` da #12 descartava `--fonte-*`, `--tamanho-*` e `--espaco-*` do CSS final: `tokens.css` declarava `--espaco-0.5`, nome inválido (o ponto), e o minificador do build derrubava a declaração e as anteriores. Resultado: **as fontes dos tokens nunca foram aplicadas no build** (título e corpo caíam em Times) e as capturas da #12 foram conferidas no servidor de desenvolvimento. Correção em `packages/ui-tokens/src/css.ts`: `--espaco-0-5`; `tokens.css` regenerado. A regressão visual do CI agora pegaria isso: o texto sairia em serifa padrão.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | axe | `aria-required-children` na paleta sem resultado e carregando: `listbox` sem `option` | A mensagem vira opção desabilitada (anunciada como as demais) |
| 2 | Hallmark FAIL 40 (render) | Borda do campo de busca da paleta e do combobox a 1,26:1 (campo sem contorno) | Campo com o estilo de campo do sistema (`classeCampo`: `painel`, borda em `borda`) |
| 3 | Hallmark FAIL 34 e 49a (render) | Abas estouram 74 px a 375 px e "Visão geral" quebra em duas linhas | Lista de abas rola na horizontal, gatilhos sem quebra de linha |
| 4 | Hallmark FAIL 49a (render) | Cabeçalho de coluna ordenável quebra em duas linhas a 320 px | `whitespace-nowrap` nos cabeçalhos |
| 5 | Hallmark FAIL 27 | `animate-pulse` do esqueleto e `animate-spin` do carregando sem variante de movimento | `motion-safe:`; com redução de movimento o esqueleto e o arco ficam parados e o texto "Carregando" (e `aria-busy`) continua |
| 6 | Hallmark REFLEX 26b | Gatilho de aba sem `:active` | `active:bg-divisor` |
| 7 | Hallmark REFLEX 72 | Texto colado na borda do item de duas linhas (razão social e CNPJ) na lista do combobox e da paleta | `py-1` nos itens |
| 8 | Hallmark WARN F1 | Aspas retas em texto das histórias | Aspas tipográficas |
| 9 | Impeccable detect | Linha de texto de 94 a 95 caracteres nas notas das histórias | `max-w-xl` nas notas e na citação |
| 10 | Impeccable audit (Theming) | Hover do primário sem efeito: `acao.fundo` já é a tinta, não há degrau mais escuro | Hover vai a `grafite`, ativo volta à tinta (ver decisão D1) |
| 11 | Impeccable critique | O painel do Item roubava o foco ao montar a tela já com o painel aberto | O foco só muda quando o painel abre ou fecha depois de montado |
| 12 | Impeccable critique | Esc na paleta largava o foco no `body` (a paleta não tem gatilho no Radix) | Guarda quem tinha o foco ao abrir e devolve a ele ao fechar |
| 13 | Impeccable critique | Combobox pelo fuzzy do cmdk: "exemplo 04" trazia os 5 itens | Filtro por texto contido, sem acento e sem caixa, e por dígitos para CNPJ |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 20 | Carimbo do Hallmark na primeira linha do CSS (`catalogo.css`) | O Conferai não é construção do Hallmark; mesmo caso da #12 e da C1 da arquitetura de informação |
| 2 | Hallmark FAIL 26a | "Sem `:focus-visible`" em `abas.tsx` | Falso positivo por arquivo: `:focus-visible` de 2 px, instantâneo, está em `tokens.css` para todo elemento. O teste de teclado confere o anel de 2 px em todo elemento que o Tab alcança em todas as histórias de componente |
| 3 | Hallmark REFLEX 49b | Link da base legal ("LC 214/2025, art. 00 (exemplo)") quebra em 2 e 3 linhas a 320 e 375 px | É citação jurídica dentro de coluna estreita: quebrar é correto, `nowrap` estouraria a coluna. Link em texto corrido pode quebrar |
| 4 | Hallmark WARN F25 | Tabela abre com 3 ou 4 colunas fora da tela a 375 px | DESIGN.md: tabelas rolam dentro de região focável por teclado e o celular é consulta, não operação; reempilhar linhas ou fixar a primeira coluna é decisão do protótipo das telas (#15), não do componente |
| 5 | Hallmark REFLEX 72 | `div.z-50 bottom -17px` e `div.fixed bottom -197px` na lista aberta | A lista do Radix flutua colada ao gatilho e a 1440 x 900 passa da dobra da própria história; o Radix reposiciona por colisão em tela real |
| 6 | axe `aria-hidden-focus` | Select aberto: o Radix põe `aria-hidden` na raiz e o gatilho continua focável por baixo | Exceção declarada só na história "Select aberto" (`acessibilidade.spec.ts`): o foco fica preso na lista, o usuário não alcança o gatilho. Corrigir pede trocar o Select do Radix |
| 7 | Impeccable (craft floor) | Cartão com raio de 12 a 16 px | Mesma decisão da #12: prevalece a direção A, cantos em esquadro (`sm` 2 px, `md` 4 px, `lg` 8 px) |
| 8 | Impeccable (reduced motion) | "Não matar movimento com 0,01 ms global" | DESIGN.md, Movimento, fixa a regra e a #12 a aprovou; o estado nunca depende de movimento (texto "Carregando", `aria-busy`, contagem no toast) |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção. Estas decisões ficam registradas aqui e no `DESIGN.md`, Components; o Douglas pode revertê-las na aprovação.

| # | Conflito | Decisão |
|---|---|---|
| D1 | `DESIGN.md` diz que o hover do primário "escurece um degrau em direção à tinta", mas `acao.fundo` já é a tinta | Hover em `grafite`, ativo em `acao.fundo`. Não há token mais escuro; criar um é decisão dos tokens |
| D2 | A issue pede botão "fantasma"; o `DESIGN.md` define o terciário (texto em `nota`, sublinhado) | **Fantasma é o terciário**: sem contorno, texto em `nota` sublinhado, hover em `realce` |
| D3 | A issue pede botão destrutivo; o tijolo não pode ser erro (decisão 1 e 2 da #12) | Destrutivo em magenta de divergência (`erro.texto` no fundo), rótulo sempre em texto; hover inverte para `erro.fundo`. Só dentro de confirmação, nunca como ação da barra |
| D4 | `DESIGN.md` pede uma moldura dupla de 2 px e 1 px com 2 px de vão; em linha de 36 px ela cresce a linha | A moldura de fora é `outline` com `outline-offset` de 2 px: não ocupa espaço, a linha continua em 36 px |
| D5 | Aviso, erro e limite com "cartão" de ícone e borda lateral | Preenchimento chapado, sem borda lateral nem sombra, ícone e título em texto. Limite do Plano usa a cor de aviso, não a de erro: não é falha |
| D6 | Abaixo de 60 rem a arquitetura de informação pede que abas virem seletor | As abas rolam na horizontal; o seletor é do protótipo das telas (#15) |
| D7 | `tailwind-merge` é o padrão do shadcn | Só `clsx`: as classes dos tokens não colidem e `className` é sempre acréscimo. Se aparecer colisão, adiciona-se `tailwind-merge` com os utilitários `texto-*` configurados |
| D8 | Estados de hover, ativo e foco só existem com ponteiro ou teclado | O Ladle redefine as variantes (`.ladle/catalogo.css`) para também valerem com `data-simular`; os componentes usam as variantes normais. O comportamento real é do teste de teclado |
| D9 | Desfazer de "Excluir Item" (sem diálogo, 7.5) e confirmação inline de chave de API | **Não cobertos** nesta etapa: o diálogo destrutivo cobre a Conta; desfazer e confirmação inline nascem com as telas |

## O que não foi verificado

- Nenhuma história foi usada numa tela real; os dados são de exemplo (CNPJs com dígito válido e inventados, códigos fora de qualquer tabela, Versão `T-0042`, alíquotas ilustrativas de 10 e 20%, nenhum conferido contra a Receita).
- O atalho `Ctrl/⌘ K` foi testado com Chromium; o conflito com a barra de busca ou de endereço em Firefox e Edge no Windows e no Linux segue como risco do protótipo (Q8).
- Leitores de tela (NVDA, VoiceOver) não foram usados: o axe e os testes de teclado não provam a leitura. Contraste vem dos tokens (44 pares por tema) e do axe nos dois temas.
- A regressão visual roda só em Chromium, só a 1280 px, com movimento reduzido.
- Perfil de teclado no macOS: os testes de teclado rodam em Linux no CI e foram rodados também no macOS.
