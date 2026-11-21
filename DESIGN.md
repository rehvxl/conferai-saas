---
name: Conferai
description: Sistema visual do Conferai, a nota de rodapé que confere, em papel quente e tinta, com tema claro e escuro.
colors:
  papel: "#f6f2e9"
  painel: "#ece6d9"
  realce: "#e2dbcc"
  elevada: "#fbf9f3"
  tinta: "#231e1a"
  grafite: "#5b524a"
  borda: "#857b71"
  divisor: "#d6cebf"
  foco: "#2f4b62"
  marca: "#b1361a"
  nota: "#2f4b62"
  acao-fundo: "#231e1a"
  acao-texto: "#f6f2e9"
  sugerida-texto: "#2f4b62"
  sugerida-fundo: "#dfe7ee"
  a-revisar-texto: "#7a4a00"
  a-revisar-fundo: "#f3e2b8"
  confirmada-texto: "#25633a"
  confirmada-fundo: "#dcebd8"
  divergente-texto: "#8a1c6e"
  divergente-fundo: "#f3dcec"
  escuro-papel: "#1b1714"
  escuro-painel: "#26211d"
  escuro-realce: "#2e2823"
  escuro-elevada: "#2b2520"
  escuro-tinta: "#f0e9dc"
  escuro-grafite: "#b2a89b"
  escuro-borda: "#7a7065"
  escuro-divisor: "#3d352e"
  escuro-foco: "#8fb3cf"
  escuro-marca: "#f08a6c"
  escuro-nota: "#8fb3cf"
  escuro-acao-fundo: "#f0e9dc"
  escuro-acao-texto: "#1b1714"
  escuro-sugerida-texto: "#8fb3cf"
  escuro-sugerida-fundo: "#1f2c38"
  escuro-a-revisar-texto: "#e8b95a"
  escuro-a-revisar-fundo: "#33290f"
  escuro-confirmada-texto: "#8fd19e"
  escuro-confirmada-fundo: "#1c2e22"
  escuro-divergente-texto: "#f0a0d8"
  escuro-divergente-fundo: "#3b1a3a"
typography:
  display:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "2.4rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  titulo-pagina:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "1.7rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  titulo-secao:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "1.35rem"
    fontWeight: 600
    lineHeight: 1.25
  titulo-bloco:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
  corpo:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  rotulo:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  legenda:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  tabela:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
  numero:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  codigo:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  numero-grande:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "1.35rem"
    fontWeight: 500
    lineHeight: 1.2
    fontFeature: "tnum"
rounded:
  nenhum: "0px"
  sm: "2px"
  md: "4px"
  lg: "8px"
  pleno: "9999px"
spacing:
  "0.5": "2px"
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
components:
  botao-primario:
    backgroundColor: "{colors.acao-fundo}"
    textColor: "{colors.acao-texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
    height: "36px"
  campo:
    backgroundColor: "{colors.painel}"
    textColor: "{colors.tinta}"
    typography: "{typography.corpo}"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
    height: "36px"
  selo-confirmada:
    backgroundColor: "{colors.confirmada-fundo}"
    textColor: "{colors.confirmada-texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  selo-divergente:
    backgroundColor: "{colors.divergente-fundo}"
    textColor: "{colors.divergente-texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  bloco-rastreabilidade:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.tabela}"
    rounded: "{rounded.nenhum}"
    padding: "12px 0"
---

# Design System: Conferai

Fonte única dos valores: `packages/ui-tokens/src/` (TypeScript, sem dependências). O frontmatter acima repete os valores só para leitura por ferramentas; se divergir do pacote, o pacote vence e o teste `packages/ui-tokens/test/tokens.test.ts` falha. Catálogo vivo em claro e escuro: `pnpm --filter @conferai/web catalogo` (Ladle, história "Tokens"). Termos do domínio seguem o `GLOSSARY.md`; público, tarefas, tom e princípios estão no `PRODUCT.md`, que este documento não repete.

## Overview

**Creative North Star: "A nota de rodapé que confere"**

O Conferai é lido como um documento conferido: papel quente, tinta escura, uma serifa de leitura nos títulos e, em toda tela de trabalho, a fonte do resultado ao alcance do olho, como uma nota de rodapé. É a direção A ("Nota de rodapé") na marca e nos documentos exportados, com a densidade e o teclado-primeiro da direção C ("Planilha que pensa") dentro do painel (`PRODUCT.md`, Brand Commitments). No painel, a marca vive em detalhes precisos e a expressão fica atrás da escaneabilidade (modo Operate). Nos documentos para o cliente final (modo Read), a nota de rodapé aparece inteira.

O sistema é plano e tipográfico. Estrutura vem de preenchimento, filete e alinhamento, não de sombra nem de cartão. Cantos em esquadro, como a moldura do Carimbo. A cor fala pouco: tinta e papel carregam quase tudo, e cada matiz que aparece diz uma coisa só (azul-nota é a fonte legal, os estados têm cada um o seu matiz).

**Princípios visuais, ligados aos princípios do PRODUCT.md**

1. **Rastreabilidade sempre visível** vira o bloco de rastreabilidade (Components), a assinatura do produto, na primeira dobra de todo resultado e em toda página de PDF.
2. **Sugerida nunca se passa por confirmada** vira a regra dos estados: cada estado tem silhueta de ícone própria, rótulo em texto e, só a Confirmada, moldura dupla de carimbo. Cor nunca é o único sinal.
3. **A responsabilidade é do profissional** pede que o aviso (história 54) use o estilo de legenda, junto da Classificação sugerida, sem alarme nem cor de erro.
4. **O produto declara seus limites** pede um lugar visual fixo para "a revisar", "não coberto" e "tabelas desatualizadas": a cor de aviso, com ícone e rótulo, colada ao dado.
5. **Feito para volume e repetição** fixa a densidade padrão de 36 px por linha, foco sempre visível e números tabulares à direita, para que ler uma coluna seja somar com os olhos.

**Key Characteristics:**

- Papel quente e tinta, sem branco puro nem preto puro (o Impeccable marca o papel como `cream-palette`; manter é decisão da direção A, PR #68).
- Plano por padrão; sombra só em camadas que flutuam.
- Cantos de 0 a 8 px, em esquadro.
- Números e códigos em mono tabular, sempre à direita em tabela.
- Estado em ícone, rótulo e cor, nesta ordem de importância.
- Português do Brasil com acentuação correta; pontuação em vírgula (ver Do's and Don'ts).

### Marca: Carimbo

Aprovada pelo Douglas em 2026-11-19 (issue #11). A forma é dos SVGs em `docs/design/marca/carimbo/`; este documento não a redesenha.

- **Logotipo:** letras de traço único com ponta reta e ponto do i em tijolo. Não usa fonte: é desenho próprio. Mínimo de 20 px de altura. Área livre proposta: a altura do "c" em volta.
- **Símbolo:** o "c" dentro de moldura dupla de carimbo. Mínimo de 32 px com moldura dupla; de 16 a 31 px usar `favicon.svg`. Ícone de app em arte de 1024, símbolo dentro de 66% (zona segura do Android).
- **Variantes:** cada peça existe em claro, escuro, mono e mono negativo.
- **Cor da marca:** o tijolo (`marca`, `#b1361a` claro, `#f08a6c` escuro) aparece **só** no ponto do i, na moldura do símbolo e em acentos não interativos. Nunca em ação primária, link, estado ou erro (decisões 1 e 2 abaixo). O ícone de app claro usa `#e0542f` na moldura sobre `#231e1a`, o par mais justo da marca (4,3:1 contra o mínimo de 3:1 de gráfico).
- **Fora do que a marca resolve:** versão de impressão (mínimos em milímetros), busca figurativa e fonética no INPI e teste com contadores seguem pendentes (`docs/design/marca/carimbo/passagem-issue-12.md`, seção 4).

### Decisões registradas na issue #12

| # | Decisão | Por quê |
|---|---|---|
| 1 | **Divergência e erro em magenta** (`#8a1c6e` claro, `#f0a0d8` escuro), sempre com ícone e rótulo | É a mais distante em matiz do tijolo (ΔE76 de 50 a 65, contra 33 a 36 do carmim, também com daltonismo simulado), então a marca e o erro não se confundem. Lê menos como "erro" por convenção, e por isso o ícone e o rótulo são obrigatórios. Alternativa descartada, carmim: `#9b1042` claro e `#ff9dba` escuro (fundos `#f6dde5` e `#3d1a27`); para voltar, trocar os quatro valores de `estado.divergente` em `cores.ts` e rodar `gerar`. |
| 2 | **O tijolo não é cor de ação primária** | Ação em vermelho-alaranjado se confunde com erro. A ação primária usa a tinta (fundo `#231e1a` com texto `#f6f2e9` no claro; fundo `#f0e9dc` com texto `#1b1714` no escuro). O teste `o tijolo da marca não é cor de ação nem de estado` guarda a regra. |
| 3 | **Objeto-assinatura: o bloco de rastreabilidade**, com forma de nota de rodapé e carimbo | Decisão C2 da arquitetura de informação (seção 14). Ver Components. |
| 4 | **Pontuação sem cadeias de ponto médio**; vírgula em listas | Decisão C5 da arquitetura de informação. Exemplo: "312 Itens, 47 sugeridos, 3 divergentes". |

Ainda abertos e fora desta issue: aprovação do Douglas ao `DESIGN.md` e aos tokens, e a decisão de manter o papel quente (`cream-palette`) já registrada como da direção A.

## Colors

Papel e tinta quentes, um azul-tinta só para a fonte legal, e quatro matizes de estado que nunca aparecem sem ícone e rótulo. Dois temas completos, claro e escuro, ambos verificados em contraste.

Os temas: o claro é o padrão; o escuro segue `prefers-color-scheme`, e `data-tema="claro"` ou `"escuro"` força um deles, em `html` ou em qualquer elemento. A escolha do usuário fica em Preferências (C5). Os valores abaixo são claro e escuro, nesta ordem; o frontmatter lista os dois.

### Neutral

- **Papel** (`#f6f2e9` / `#1b1714`): fundo da página. Quente, nunca branco puro.
- **Painel** (`#ece6d9` / `#26211d`): painéis, tabelas e campos. Um degrau de preenchimento, sem sombra.
- **Realce** (`#e2dbcc` / `#2e2823`): linha em hover ou selecionada. O escuro foi escurecido em relação à marca para a borda continuar com 3:1 sobre ele.
- **Elevada** (`#fbf9f3` / `#2b2520`): menus, popovers e diálogos. No escuro é quem separa a camada, porque a sombra quase não aparece.
- **Tinta** (`#231e1a` / `#f0e9dc`): texto principal e letras do logotipo.
- **Grafite** (`#5b524a` / `#b2a89b`): texto secundário e placeholder (placeholder também precisa de 4,5:1).
- **Borda** (`#857b71` / `#7a7065`): contorno de controle, 3:1 sobre as quatro superfícies.
- **Divisor** (`#d6cebf` / `#3d352e`): filete decorativo entre linhas de tabela. Não é exigido em 3:1 pelo WCAG e por isso **nunca** delimita um controle sozinho.

### Primary

- **Tinta como ação** (`acao.fundo` `#231e1a` com `acao.texto` `#f6f2e9` / `#f0e9dc` com `#1b1714`): botão primário e controle marcado. É a única ação primária; a tela tem uma por vez.
- **Nota** (`#2f4b62` / `#8fb3cf`): base legal e links, sempre sublinhados. O mesmo azul serve ao anel de foco (`foco`), que então é lido como "isto está selecionado para você".

### Secondary

- **Marca, tijolo** (`#b1361a` / `#f08a6c`): ponto do i, moldura do símbolo e acentos não interativos. Ver Marca.

### Estados da Classificação e da conferência

Cada estado tem `texto` (usado em ícone, rótulo e filete) e `fundo` (preenchimento do selo), ambos com 4,5:1 entre si e sobre as quatro superfícies.

- **Sugerida** (`#2f4b62` sobre `#dfe7ee` / `#8fb3cf` sobre `#1f2c38`): proposta da IA ou da regra, ainda não aceita.
- **A revisar** (`#7a4a00` sobre `#f3e2b8` / `#e8b95a` sobre `#33290f`): marca sobre Classificação sugerida de baixa confiança ou sem validação. É também a cor de **aviso** geral (tabelas desatualizadas, cobertura parcial).
- **Confirmada** (`#25633a` sobre `#dcebd8` / `#8fd19e` sobre `#1c2e22`): ato do profissional, com quem e quando. É também a cor de **sucesso**.
- **Divergente** (`#8a1c6e` sobre `#f3dcec` / `#f0a0d8` sobre `#3b1a3a`): resultado que não bate com o esperado. É também a cor de **erro**.

Os papéis genéricos `erro`, `aviso` e `sucesso` existem nos tokens como apelidos com os mesmos valores, para formulário e sistema não inventarem outro vermelho.

### Named Rules

**The Never-Color-Alone Rule.** Sugerida, a revisar, confirmada e divergente se distinguem por ícone, rótulo e cor, nessa ordem de peso, em tela, PDF e planilha. A razão de luminância entre os matizes é baixa; quem separa é a forma e o texto.

**The Brick Stays In The Mark Rule.** O tijolo não entra em botão, link, estado nem mensagem de erro. Se uma tela precisar de um vermelho, é o magenta de divergência, com ícone.

**The One Ink Rule.** Uma ação primária por tela, em tinta. O resto é contorno (`borda`) ou texto sublinhado em azul-nota.

### Contraste

WCAG 2.2 AA verificado por script (`packages/ui-tokens/src/contraste.ts`, rodado no `pnpm test`): 44 pares por tema, texto a 4,5:1 e borda, foco, gráfico e ação a 3:1, sobre papel, painel, realce e elevada. O teste falha se qualquer par cair. A página "Cores" do Ladle mostra a razão de cada par nos dois temas. As menores folgas são da borda sobre realce: 3,01:1 no claro e 3,00:1 no escuro, no limite; nenhuma cor de borda pode ficar mais clara (claro) ou mais escura (escuro) sem rerodar o teste. Em texto, a menor é a confirmada sobre realce no claro, 5,2:1.

## Typography

**Display Font:** Literata (variável, eixo `opsz`), com Georgia como reserva.
**Body Font:** Atkinson Hyperlegible Next (variável), com `system-ui` como reserva.
**Label/Mono Font:** JetBrains Mono (variável), com `ui-monospace` como reserva.

**Character:** a serifa dá o ar de documento aos títulos e à marca em documentos; a sans desenhada para legibilidade carrega a interface; a mono, com algarismos tabulares, carrega números e códigos fiscais. Todas SIL OFL 1.1, carregadas por `@fontsource-variable`, com latin e latin-ext (ç ã õ ê á é í ó ú à ü ª º conferidos na página "Tipografia").

### Hierarchy

Escala em rem, base de 16 px: 14, 16, 18, 21,6, 27,2 e 38,4 px. Piso de 16 px no corpo, 14 px em tabela, legenda e rótulo, nada abaixo de 12 px (nenhum token usa menos de 14). Os pisos são propostos e **sem teste com usuários**; o público tem mais de 10 anos de profissão.

- **Display** (Literata 600, 2,4rem, 1,15, -0,01em): só em documentos exportados e na landing.
- **Título de página** (Literata 600, 1,7rem, 1,2): `h1` das telas e dos documentos.
- **Título de seção** (Literata 600, 1,35rem, 1,25): `h2`.
- **Título de bloco** (Atkinson 600, 1,125rem, 1,3): cabeçalho de painel e de tabela dentro do painel, onde a serifa pesaria.
- **Corpo** (Atkinson 400, 1rem, 1,55): texto corrido. Medida de 65 a 72 caracteres (`72ch`) em ajuda e documentos.
- **Rótulo** (Atkinson 500, 0,875rem, 1,4): cabeçalho de coluna, rótulo de campo, selo. Sem caixa alta e sem espaçamento entre letras.
- **Legenda** (Atkinson 400, 0,875rem, 1,45): avisos, ajuda de campo, metadados.
- **Tabela** (Atkinson 400, 0,875rem, 1,4): texto em célula.
- **Número** e **Código** (JetBrains Mono 400, 0,875rem, tabular): valores, CNPJ, NCM, NBS, CST, cClassTrib. À direita em tabela.
- **Número grande** (JetBrains Mono 500, 1,35rem, tabular): total de uma Simulação, no máximo um por tela.

### Named Rules

**The Tabular Rule.** Todo número e todo código fiscal em mono, `font-variant-numeric: tabular-nums`, alinhado à direita em coluna. Número em Atkinson solta a coluna.

**The No-Caps Rule.** Rótulo, cabeçalho de tabela e etiqueta em Atkinson, uma linha abaixo, caixa baixa normal, sem tracking. Nada de rótulo em caixa alta espaçada e nada de eyebrow.

**The Serif Stays In Documents Rule.** Literata é título de página, de seção e de documento; dentro de painel de trabalho o título é Atkinson.

## Layout

Painel em largura fluida, com barra superior e abas por Empresa atendida, sem barra lateral (`docs/design/arquitetura-informacao.md`, seção 4). Mestre-detalhe para Itens: lista ao lado, painel do Item aberto.

**Espaçamento:** múltiplos de 4 px, `--spacing: 0.25rem` no Tailwind. Passos nomeados: 0,5 (2 px), 1 (4), 2 (8), 3 (12), 4 (16), 5 (20), 6 (24), 8 (32), 10 (40), 12 (48), 16 (64). Mais espaço acima de um título do que abaixo (pelo menos o dobro).

**Densidade do painel:** padrão de 36 px por linha e de controle, células de 12 por 6 px (o alto da faixa de 32 a 36 px da arquitetura de informação); opção "confortável" nas Preferências (C5), de 44 px, células de 16 por 10 px, aplicada com `data-densidade="confortavel"`. Alvo mínimo de 24 por 24 px (WCAG 2.5.8). A densidade nunca esconde base legal nem Versão das tabelas.

**Contêiner:** texto corrido até `72ch`; documentos e ajuda centralizados. Tabelas rolam dentro de região focável por teclado; o corpo da página não rola na horizontal (`overflow-x: clip` em `html` e `body`, que preserva `position: sticky`).

**Pontos de quebra:** os do Tailwind v4 (640, 768, 1024, 1280 e 1536 px). O celular é consulta, não operação; reempilhar tabela para o celular é decisão do protótipo.

## Elevation & Depth

Plano por padrão. A estrutura vem de preenchimento (`painel`, `realce`), de borda e de filete (`divisor`), não de sombra. Sombra só aparece em camadas que flutuam, com deslocamento e desfoque.

### Shadow Vocabulary

- **Popover** (claro `0 6px 16px -4px rgb(35 30 26 / 0.22), 0 1px 3px rgb(35 30 26 / 0.14)`; escuro com preto a 0,55 e 0,4): menus e popovers, sobre a superfície `elevada`.
- **Diálogo** (claro `0 16px 40px -8px rgb(35 30 26 / 0.3), 0 2px 6px rgb(35 30 26 / 0.16)`; escuro com preto a 0,65 e 0,45): diálogo, só quando a tarefa exige interromper (`PRODUCT.md`, arquitetura de informação 7.5).

### Named Rules

**The Flat-By-Default Rule.** Cartão, painel, linha e campo não têm sombra. Sombra declara "esta camada flutua".

**The Declare-Elevation-Once Rule.** Uma camada usa borda ou sombra, não as duas. Sem "cartão fantasma" (borda sob sombra larga) e sem cartão dentro de cartão.

## Shapes

Cantos em esquadro, como a moldura do Carimbo: `sm` 2 px (campo, botão, selo), `md` 4 px (painel, menu), `lg` 8 px (diálogo), `pleno` só para indicadores pequenos. Sem pílula em controle de tamanho normal e sem raio generoso de cartão de app.

**Moldura de carimbo:** a forma que carrega o estado Confirmada. Dois filetes quadrados concêntricos, o de fora de 2 px e o de dentro de 1 px, com 2 px de vão, na cor `confirmada.texto`. Só a Confirmada a usa; a Sugerida tem moldura simples tracejada. O símbolo da marca usa a mesma geometria, então a moldura é o elo entre marca e produto.

**Silhuetas de estado** (ícone de 14 a 16 px, traço de 1,5 px; a moldura quadrada fica com a marca e nenhum ícone a usa):

- Sugerida: círculo tracejado.
- A revisar: triângulo.
- Confirmada: círculo cheio com marca de verificação.
- Divergente: losango com sinal de diferente.

## Components

Os componentes base vivem em `apps/web/componentes/ui` (shadcn/ui sobre Radix, copiados e adaptados aos tokens) e têm histórias com todos os estados, em claro e escuro, no Ladle: `pnpm --filter @conferai/web catalogo`, grupo "Componentes". O CI roda `ladle build`, axe em toda história nos dois temas, testes de teclado e regressão visual por screenshot (`apps/web/testes/`). As decisões desta etapa e os achados da revisão cruzada estão em `docs/design/revisao-cruzada-componentes.md`. O que muda aqui em relação ao texto anterior: o fantasma é o terciário (D2), o destrutivo é magenta de divergência (D3), o hover do primário vai a `grafite` porque `acao.fundo` já é a tinta (D1), a moldura de fora do carimbo é `outline` para não crescer a linha (D4).

### Bloco de rastreabilidade (assinatura do produto)

O mesmo conteúdo em tela, PDF e planilha (arquitetura de informação, 7.1): **Versão das tabelas**, **base legal**, **origem**, **estado** e, quando confirmada, **quem e quando**. Aparece na primeira dobra de Item, Simulação, relatório de Auditoria e detalhe de tabela, e no cabeçalho ou rodapé de toda página de PDF. Sem o bloco, o resultado é um defeito.

- **Forma de nota de rodapé:** sem caixa, sem sombra e sem fundo próprio. Um filete curto de 2 px em tinta e 64 px de largura (`w-16`), no alto, separa o resultado da nota, como o traço que abre as notas de uma página.
- **Duas colunas:** rótulo em `rotulo` e `grafite` à esquerda; valor em `tabela` à direita. Datas, versões e códigos em mono (`codigo`). A base legal em `nota`, sublinhada, e é link para o trecho.
- **Estado como carimbo:** Confirmada com moldura dupla, ícone e rótulo; Sugerida com moldura simples tracejada, ícone e rótulo. Quem e quando só aparecem na Confirmada.
- **Mesma forma em PDF:** o filete e as duas colunas vão no cabeçalho ou rodapé de cada página, em tinta sobre papel, com o estado dito em texto (o PDF pode sair em preto e branco).
- **Componente:** `BlocoRastreabilidade`, história "Rastreabilidade, Bloco" no Ladle, claro e escuro, com valores ilustrativos.

### Selo de estado

Retângulo de 2 px de raio, `fundo` do estado, ícone e rótulo em `texto` do estado, estilo `rotulo`, 2 por 8 px de espaçamento. O rótulo é sempre o nome do estado em português ("Sugerida", "A revisar", "Confirmada", "Divergente"). Em lista, o selo vem com a origem (regra ou IA) quando sugerida.

### Botões

- **Primário:** tinta de fundo, texto `acao.texto`, `rotulo`, 36 px de altura, 2 px de raio, 16 px de espaçamento horizontal. Um por tela.
- **Secundário:** contorno de 1 px em `borda`, texto em `tinta`, mesma altura.
- **Terciário (fantasma):** texto em `nota`, sublinhado, sem contorno; hover em `realce`.
- **Destrutivo:** fundo `erro.texto`, texto `papel`, só dentro de confirmação; hover inverte para `erro.fundo`.
- **Estados:** hover leva o primário a `grafite` (não há degrau mais escuro que a tinta) e preenche o secundário com `realce`; `:active` desloca nada e só aprofunda o preenchimento; desabilitado usa borda tracejada e texto em `grafite`, nunca só opacidade. Transições de 100 ms.

### Campos

Fundo `painel`, borda de 1 px em `borda` (3:1), 2 px de raio, 36 px de altura, rótulo sempre visível acima. Placeholder em `grafite`. Erro com texto, ícone e borda em `divergente.texto`, e mensagem que diz o problema e a saída.

### Foco

Anel de 2 px sólido em `foco`, a 2 px de deslocamento, em todo elemento focável, **sem transição** (aparece instantâneo). 3:1 sobre as quatro superfícies. O anel não pode ser coberto por barra fixa (WCAG 2.4.11).

### Superfícies do navegador

Seleção de texto em `nota` com texto `papel`; cursor de texto em `tinta`; `accent-color` na cor da ação; barra de rolagem em `borda` sobre `papel`; `color-scheme` por tema. Tudo gerado em `tokens.css`, para nenhum padrão do navegador ficar sem tema.

### Movimento

Movimento serve a estado, não a enfeite. Durações: rápida 100 ms (hover, foco de lista), base 160 ms (abrir menu, trocar aba), lenta 280 ms (painel que entra). Curvas: `saida` `cubic-bezier(0.16, 1, 0.3, 1)` para entradas, `padrao` `cubic-bezier(0.4, 0, 0.2, 1)` para o resto. Animar só `transform`, `opacity` e cor; nunca `width`, `height`, `top` ou `left`, e nunca `transition: all`. Com `prefers-reduced-motion: reduce` todas as durações caem para 0,01 ms e animações rodam uma vez, sem rolagem suave; o conteúdo não depende de movimento para aparecer.

## Do's and Don'ts

### Do:

- **Do** pegar toda cor, fonte, espaço, raio, sombra e duração dos tokens (`bg-papel`, `text-tinta`, `texto-corpo`, `rounded-sm`, `p-4`); nenhum valor solto (`CODING_STANDARDS.md`, Frontend).
- **Do** mostrar base legal e Versão das tabelas na primeira dobra de todo resultado, no bloco de rastreabilidade.
- **Do** dar a cada estado ícone, rótulo e cor; e dizer a origem (regra ou IA) quando sugerida.
- **Do** pôr números e códigos em mono tabular, à direita em coluna.
- **Do** usar vírgula em listas e junções ("312 Itens, 47 sugeridos, 3 divergentes"; "cClassTrib, base legal, Versão das tabelas").
- **Do** escrever em português do Brasil com acentuação completa, com os termos do `GLOSSARY.md`.
- **Do** manter as duas listas de tema (claro e escuro) sempre em par: todo token novo nasce com os dois valores e com os pares de contraste no teste.
- **Do** rodar a revisão cruzada (Impeccable e Hallmark) em mudança visual relevante e levar à aprovação do Douglas.

### Don't:

- **Don't** usar o tijolo da marca em botão, link, estado ou erro.
- **Don't** deixar a cor sozinha dizer sugerida, confirmada ou divergente.
- **Don't** encadear com ponto médio, nem em texto, nem em metadado, nem em navegação. Vírgula ou sinal claro.
- **Don't** usar rótulo em caixa alta espaçada, eyebrow, emoji como ícone ou ícone em fonte de símbolos.
- **Don't** pôr sombra em cartão, painel, linha ou campo; nem cartão dentro de cartão; nem borda sob sombra larga.
- **Don't** usar o tema padrão do Tailwind ou do shadcn sem customização: o tema do Conferai apaga a paleta, as fontes, os raios e as sombras padrão (`tailwind.css`).
- **Don't** imitar o gov.br, nem desenhar donuts, KPIs decorativos e "robô" de IA (anti-referências do `PRODUCT.md`).
- **Don't** inventar métrica, depoimento ou logo de cliente; nenhum existe.
- **Don't** usar texto abaixo de 14 px em leitura nem abaixo de 12 px em lugar nenhum.
- **Don't** animar `width`, `height`, `top` ou `left`, nem usar `transition: all`.
- **Don't** usar o exemplo de código fiscal do `PRODUCT.md` ("cClassTrib 200034, redução de 60%") em página pública: é ilustrativo e não verificado.

### Gráficos

Decisões da issue #17 (`docs/design/prototipos-onda2.md`, seção Gráficos). Componentes em `componentes/ui/grafico.tsx`, com história "Componentes/Gráficos" no Ladle.

- **Forma pelo dado.** Partes de um todo ao longo do tempo: barras empilhadas, com linha tracejada para o "antes". Uma série por Cenário: linhas, no máximo três, num só eixo (nunca dois). Mais que isso é tabela. Nada de pizza, donut ou medidor.
- **A tabela vem primeiro.** O gráfico repete uma tabela que está na mesma tela e é para apresentar ao cliente; nunca é a única forma de ler o dado.
- **Nunca só a cor.** Cada série tem textura (sólido, hachura, pontos) ou traço (contínuo, tracejado, pontilhado) e marcador (círculo, quadrado, triângulo) próprios, e a legenda usa a mesma forma. A cor vem de `tinta`, `nota`, `grafite`, `painel` e `borda`; o tijolo não entra. O gráfico se lê impresso em preto e branco.
- **Eixos:** base em zero, grade de 1 px em `divisor` (4 ou 5 linhas), eixo de base em `borda`, texto de 14 px em mono tabular, sem sombra, gradiente nem 3D. O SVG é desenhado na largura real do contêiner, sem escalar, para o texto não encolher no celular.
- **Acessível:** `figure` com `figcaption`, `role="img"` com resumo em texto, legenda em HTML; o desenho é `aria-hidden`. Sem animação e sem dica flutuante: a tabela traz cada número.
- **Documento exportado:** o PDF é sempre em papel claro (`data-tema="claro"`), qualquer que seja o tema da tela.

### Páginas públicas (landing e preços)

**Landing: "Edição do dia"** (aprovada pelo Douglas em 2026-11-20, depois de protótipos de motion e paleta; pesquisa em `docs/research/design-landing.md` e `docs/research/marca-e-parcerias.md`). A landing é a edição diária do Conferai, no idioma do caderno de economia e do formulário contínuo, e o assunto real carrega a identidade, não a paleta:

- **Tipografia própria da landing** (Google Fonts, OFL, em `componentes/landing/fontes.ts`): Newsreader na manchete, nos títulos e no texto corrido; Inter Tight na navegação, nas retrancas e nas legendas; IBM Plex Mono nos códigos e na tabela de cotações; Barlow Condensed e Courier Prime só no formulário contínuo. O painel segue com Literata, Atkinson e JetBrains Mono.
- **Cor:** papel de jornal e tinta, com valores próprios em `componentes/landing/caderno.css` (claro e escuro); tijolo só na marca e nas retrancas; a edição extra é a faixa invertida; azul e âmbar só como estado de Item; zebra neutra (o verde é da Confirmada).
- **Estrutura:** cabeçalho da edição com a navegação, primeira página (manchete, colunas com fio, a citação do art. 125, Itens do dia como cotações), caderno de Classificação em formulário contínuo, telas reais do painel como foto com legenda, edição extra da nova Versão, agenda, Fontes desta edição, classificados (Planos) e expediente.
- **Imagem:** telas reais do produto (`public/landing/`), capturadas de uma Empresa atendida de exemplo, nunca mockup; códigos e base legal reais da tabela vigente, com a Versão e a data; o que é exemplo é dito.
- **Movimento (exceção das páginas públicas):** GSAP com ScrollTrigger, SplitText e Lenis, só em transform, opacidade e recorte: a manchete sobe por linha uma vez, a citação é datilografada, o formulário se preenche preso à rolagem, as telas se revelam e o valor antigo é riscado na edição extra. Com movimento reduzido ou sem JavaScript, tudo aparece pronto, sem Lenis.
- **Preços** (`/precos`) segue com o sistema do painel; o `h1` usa o display (2,4 rem), os controles a densidade "confortável" e o preço em mono tabular no passo 3xl.

## O que não foi verificado

- As cores derivadas (realce, elevada, divisor e os estados sugerida, a revisar e confirmada) foram escolhidas e testadas em contraste, mas **não** testadas em tabela real, em impressão em preto e branco, com daltonismo simulado (só as candidatas à divergência foram) nem com contadores.
- A densidade de 36 px e os pisos de 14 e 16 px são propostas, sem teste com usuários.
- O magenta contra o tijolo foi medido na nota de passagem (ΔE76 e simulação de Machado 2009), não em tela pequena nem em impressão.
- O formato NativeWind (`@conferai/ui-tokens/nativewind`) foi exercitado no protótipo `apps/app` (#19), no navegador com Expo web; no iOS e no Android reais, não. Os nomes das famílias de fonte nativas existem (um por peso, registrados com expo-font), mas o desenho nativo (tipo dinâmico, sp, tonal elevation) não foi medido num aparelho.
- Versão de impressão e PDF: os tokens valem, mas nenhum gabarito de PDF foi desenhado.
