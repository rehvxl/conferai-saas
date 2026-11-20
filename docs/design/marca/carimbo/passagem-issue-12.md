# Passagem da marca Carimbo para a issue #12 (DESIGN.md e ui-tokens)

Marca aprovada pelo Douglas em 2026-11-19 (issue #11). Este arquivo reúne o que a #12 precisa para escrever a seção de marca do `DESIGN.md` e os tokens. A fonte de verdade da forma são os SVGs desta pasta; a fonte dos valores é `../ferramentas/opcoes.mjs`. Nada aqui define telas.

## 1. Valores finais

### Cores

Os nomes são só uma sugestão; a #12 decide os tokens. Valores em minúsculas, conferidos por `../ferramentas/contraste.mjs` (26 de 26 pares passam WCAG 2.2 AA).

| Papel | Claro | Escuro | Uso na marca |
|---|---|---|---|
| Papel | `#f6f2e9` | `#1b1714` | fundo da página |
| Superfície | `#ece6d9` | `#26211d` | painéis e tabelas |
| Tinta | `#231e1a` | `#f0e9dc` | texto principal, letras do logotipo, "c" do símbolo |
| Grafite | `#5b524a` | `#b2a89b` | texto secundário |
| Borda | `#857b71` | `#7a7065` | campos e divisórias (3:1 sobre papel e superfície) |
| Marca (tijolo) | `#b1361a` | `#f08a6c` | ponto do i e moldura do símbolo |
| Nota | `#2f4b62` | `#8fb3cf` | base legal e links |

Ícone de app (arte de 1024 sem cantos): claro, fundo `#231e1a`, "c" `#f6f2e9`, moldura `#e0542f`; escuro, fundo `#0f0c0a`, "c" `#f0e9dc`, moldura `#f08a6c`. O par moldura sobre fundo do ícone claro é o mais justo da marca (4,3:1; mínimo de gráfico 3:1).

O papel é quente (`#f6f2e9`) e o Impeccable o marca como "bege padrão" (`cream-palette`); a decisão de manter é da direção A (ver PR #68).

### Fontes (todas SIL OFL 1.1, Google Fonts, com latin e latin-ext)

| Papel | Família | Pesos usados |
|---|---|---|
| Títulos e marca em documentos | Literata (eixo opsz) | 400 a 700 |
| Interface e texto corrido | Atkinson Hyperlegible Next | 400 a 700 |
| Códigos, números, tabelas | JetBrains Mono (com `tabular-nums`, à direita nas tabelas) | 400 e 500 |

Teste de português feito na página da opção: ç ã õ ê á é í ó ú à ü ª º e maiúsculas acentuadas. O logotipo não usa fonte: é desenho próprio em SVG.

### Escala de texto usada nas páginas de apresentação

14, 16, 18, 21,6, 27,2 e 38,4 px (0,875; 1; 1,125; 1,35; 1,7 e 2,4 rem). Entrelinha 1,55 no corpo e 1,15 a 1,2 nos títulos. É a escala das páginas de marca, não uma proposta fechada para o painel.

Pisos propostos, sem teste com usuários: 16 px no corpo, 14 px em tabela densa e em legenda, nada abaixo de 12 px. O público tem mais de 10 anos de profissão (`PRODUCT.md`).

## 2. Tamanhos mínimos da marca (digital)

Vistos em captura de Chrome em tamanho real; não foram testados em dispositivos nem em impressão.

| Peça | Mínimo | Observação |
|---|---|---|
| Logotipo | 20 px de altura | a altura-x passa de 12 px e o ponto do i se vê; em 16 px ainda se lê, mas o ponto vira pixel |
| Símbolo completo (moldura dupla) | 32 px | em 24 px os dois filetes se fundem |
| Símbolo de 16 a 31 px | usar `favicon.svg` | moldura de 2 px e "c" de traço 2, desenhado em grade de 16 px |
| Favicon | 16 e 32 px | `favicon.svg` (o "c" fica com a borda esquerda no pixel) |
| Ícone de app | arte 1024 | símbolo dentro de 66% (zona segura do Android) |
| Área livre | altura do "c" em volta do logotipo | proposta |
| Impressão | a medir | os SVGs são vetoriais, mas nenhum mínimo em milímetros foi testado |

## 3. Restrição obrigatória: cor de divergência e erro

O tijolo da marca (`#b1361a` no claro, `#f08a6c` no escuro) é vermelho-alaranjado, a cor que quase todo produto usa para erro. A cor de divergência e de erro do Conferai **não pode ser essa**: precisa ser claramente distinta em matiz e em diferença perceptível, e **nunca pode depender só de cor** (`PRODUCT.md`, princípio 2: sugerida, confirmada e divergente precisam de ícone e rótulo).

Consequências para a #12:

- No lugar do papel "carimbo" que as páginas de apresentação mostram (igual ao tijolo), o token de divergência deve ser outro e vir de decisão sua. Na página do Carimbo, o swatch "Carimbo" é só a cor da marca.
- Se o tijolo for usado também em ação primária (botão, link de ação), a confusão com erro cresce. As páginas da marca o reservam ao ponto do i e à moldura; **uso em ação fica para a #12 decidir**, e minha sugestão é não usar.
- O estado também vai em ícone (forma diferente da moldura quadrada da marca) e em rótulo ("Divergente"), em tela, PDF e planilha.

### Critério que usei

Matiz a pelo menos 25° do tijolo; diferença de cor (CIE Lab, ΔE76) de pelo menos 30 do tijolo, com daltonismo simulado (protanopia e deuteranopia, Machado 2009) também acima de 30; contraste de no mínimo 4,5:1 sobre papel e superfície nos dois temas (texto); e diferença clara do azul de nota. A razão de luminância entre as candidatas e o tijolo é baixa (1,3 a 1,4:1), então **a distinção é de matiz, não de brilho**: por isso o ícone e o rótulo são obrigatórios.

### Duas candidatas, sem decidir

| | Claro | Escuro |
|---|---|---|
| **A. Carmim** | `#9b1042` (matiz 338°, 7,4:1 no papel e 6,6:1 na superfície; ΔE do tijolo 36, com daltonismo 40 e 32) | `#ff9dba` (matiz 342°, 9,1:1 e 8,2:1; ΔE 33, com daltonismo 34 e 33) |
| **B. Magenta** | `#8a1c6e` (matiz 315°, 7,6:1 e 6,8:1; ΔE do tijolo 65, com daltonismo 65 e 63) | `#f0a0d8` (matiz 318°, 9,1:1 e 8,1:1; ΔE 50, com daltonismo 50 e 50) |

- **A, carmim:** continua lendo como vermelho, o que ajuda quem espera "vermelho é problema", mas a margem é menor: matiz a cerca de 33° do tijolo e ΔE por volta de 33 a 36. Em tela pequena e em impressão em preto e branco a diferença entre o carmim e o tijolo some; ícone e rótulo seguram.
- **B, magenta:** distância grande do tijolo (ΔE de 50 a 65), à custa de ler menos como "erro" por convenção. Mais seguro contra confusão com a marca, mais dependente de ícone e rótulo para ser entendido.

Distância de ambas ao azul de nota: ΔE de 44 a 64. Contraste de ambas contra a tinta é baixo (cerca de 2:1): não use a cor sozinha para separar divergência de texto.

Não testei as candidatas em tabela, em PDF nem com contadores, nem em impressão. A escolha de uma delas (ou de outra) é da #12.

## 4. O que não está resolvido

- Cor de divergência e erro (acima).
- Uso do tijolo em ação primária.
- Busca figurativa e fonética no INPI e parecer de PI sobre o nome e o símbolo (`PRODUCT.md`, Brand Commitments).
- Versão de impressão (mínimos em milímetros, fundo de uma cor, carimbo em PDF).
- Teste da marca com contadores.
