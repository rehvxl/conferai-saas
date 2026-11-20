# Revisão cruzada dos protótipos da onda 2 (issue #17)

As telas (`componentes/telas/transicao-*.tsx`, `relatorio*.tsx`, `simulador-publico.tsx`), os componentes (`componentes/ui/grafico.tsx`, `componentes/transicao/`) e as rotas novas do `apps/web` são do Impeccable, exceto o **Simulador público (P6)**, que é Persuade e foi construído com o **Hallmark** (v2.0.0, `.claude/skills/hallmark`) sobre o `DESIGN.md` como sistema travado. A revisão é dupla, como na #15:

- **Impeccable:** `impeccable detect` sobre os fontes novos (regex, 19 arquivos) e sobre sete rotas renderizadas (R1, R2, R3, R4, R5, relatório e P6 com resultado) a 1280 e a 390 px; as cinco dimensões de `audit.md` e as heurísticas de `critique.md` lidas contra o código e as capturas.
- **Hallmark:** `sloplint.mjs --scope app` estático nas pastas novas; `--render --url` em sete rotas (P6 com resultado, R1, R2, R3, R4, R5 e o relatório da Projeção), com o tier de render nos tamanhos que a ferramenta fixa (320 a 1920 px).
- **Mecânico:** `pnpm --filter @conferai/web prototipos:testar` (650 testes passam, 37 de regressão visual rodam só em Linux): axe WCAG 2.0, 2.1 e 2.2, A e AA, em toda tela e estado nos dois temas a 1280 e a 390 px, mais a borda da janela no celular; 33 testes de teclado; regressão visual em Docker (Linux x64, Chromium 1.65.1); catálogo do Ladle (axe, teclado e imagens) com as histórias de gráficos; `pnpm --filter @conferai/web test`; Biome e `tsc` limpos.

**Limites:** quem construiu é quem revisou; não é uma revisão independente (mesmo limite das #12, #14 e #15). O render do Hallmark e o `detect` por URL rodam só no esquema claro e em parte das rotas; o escuro é coberto pelo axe (todas as telas e estados), pelo contraste dos tokens e pela regressão visual. Impressora, PDF real, leitor de tela, toque real e navegadores além do Chromium não foram usados. Nenhuma das ferramentas substitui a aprovação do Douglas.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | Captura a 390 px | Os oito anos do eixo do gráfico se encostavam (`2026202720282029…`); o axe não vê isso | Abaixo de 46 px por faixa o ano vira os dois últimos dígitos |
| 2 | Captura | O gráfico aparecia a meio caminho de uma animação: o Tailwind aplica `transition` a atributos do SVG | `transition-none` em todo elemento do gráfico (`DESIGN.md`: nunca animar `width`, `height`, `top` ou `left`) |
| 3 | Teste de teclado, build de produção | `/relatorio` dava 500: `lerPercentual` morava num módulo `"use client"` e a página de servidor a chamava | Movida para `dominio/projecao.ts` (código puro) |
| 4 | Teste novo | A tabela do relatório passava da folha A4 e rolava dentro do PDF | Tabela compacta no PDF (sem "R$" nas células, títulos curtos, sem percentual, sem a fase na linha, `--celula-x` de 6 px); o teste confere que nenhuma tabela rola dentro da folha, nos três relatórios |
| 5 | Hallmark REFLEX 39b | "Limpar a carga atual" era um botão de 24 px dentro da legenda | Botão fantasma na altura padrão, em linha própria |
| 6 | Impeccable detect (advisory) | "Nacional." sozinha na última linha de "Não cobre" | Espaço sem quebra em "Simples Nacional" |
| 7 | Catálogo (teclado) | O teste do anel de foco percorre toda história com até 80 Tabs e passou de 30 s com o catálogo maior | `test.setTimeout(120_000)` nesse teste |
| 8 | Leitura | Os atalhos novos (`n`, `Shift+C`, `Ctrl/⌘ Enter` em Transição) não estavam na lista de atalhos (`?`) | Grupo "Transição da reforma" em `DialogoAtalhos` |
| 9 | Teste de teclado | `Ctrl/⌘ Enter` não salvava o Cenário com o foco fora do formulário | Comportamento herdado da Nova Simulação (S2): vale com o foco no formulário. O teste foca o campo antes; nenhuma mudança de produto |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 26a e REFLEX 26b (estático), `transicao-simulacao.tsx` e `simulador-publico.tsx` | "Sem `:focus-visible`, `:active`, `:disabled`" | Falso positivo por arquivo, como nas #14 e #15: o anel de 2 px está em `tokens.css` e os estados estão em `Botao` e `Campo`. O teste de teclado confere o anel |
| 2 | Hallmark FAIL 73 (render), R5 | "h2 sobre linhas da tabela de Itens" | Falso positivo: a tabela de Itens rola numa região de 24 rem (`scrollHeight` 1542 contra `clientHeight` 384) e as linhas cortadas têm retângulo sob o `h2` seguinte; `elementFromPoint` no `h2` devolve o próprio `h2` e a região termina 24 px acima dele |
| 3 | Hallmark REFLEX 49b, R2 a 320 px | O nome do Cenário quebra em 2 a 4 linhas | Mesma decisão da #15 (recusado 2): é nome numa coluna estreita; `nowrap` empurraria a página para rolagem horizontal, que é pior |
| 4 | Hallmark WARN F25, 375 px | Tabelas abrem com colunas fora da tela | Decisão da #15 (conflito 6 da #14): a coluna que nomeia a linha fica fixa e a tabela rola na região focável |
| 5 | Hallmark REFLEX 72, relatório a 375 px | "Texto até a borda da tela" | A folha A4 (210 mm) está dentro da região rolável "Prévia do PDF"; o texto está na folha, não na página |
| 6 | Hallmark `data-viz.md` | Barras com no máximo 24 px de espessura | As barras vão até 44 px para a hachura de 6 px de período continuar legível, com só oito faixas; o gráfico é para apresentar e imprimir |
| 7 | Impeccable (critique), R1 | A tabela só começa abaixo da primeira dobra, depois do bloco de rastreabilidade, do aviso e da carga atual | A carga atual define a tabela (sem ela não há o "antes"), e o bloco de rastreabilidade na primeira dobra é regra do produto (princípio 1). Os campos ocupam duas linhas; a tabela vem antes do gráfico, como a 6.11 pede |
| 8 | Impeccable (Persuade), P6 | O herói dividido (texto de um lado, produto do outro) é o gabarito genérico | O produto do lado é um formulário que funciona e é a ação da página, não uma figura; o `DESIGN.md` está travado e a landing (#16, C2) já tomou a mesma decisão |
| 9 | Impeccable (critique), P6 | A coluna do título fica vazia abaixo da frase | É o preço do teto tipográfico (waiver 78 da landing) e do formulário alto ao lado; preencher com texto contrariaria o limite de palavras por tela do Hallmark |
| 10 | Impeccable (reduced motion) | "Não matar movimento com 0,01 ms global" | `DESIGN.md`, Movimento, fixa a regra; o gráfico nem anima |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção. O Douglas pode reverter qualquer uma.

| # | Conflito | Decisão |
|---|---|---|
| O1 | A tarefa pede "siga o DESIGN.md" para gráficos, e o `DESIGN.md` não tem seção de gráficos | As regras saem do que ele já fixa (plano, sem donut nem KPI decorativo, mono tabular, 3:1 para gráfico), estão em `prototipos-onda2.md` e entraram no `DESIGN.md`, seção Gráficos, depois da aprovação abaixo |
| O2 | Hallmark (`data-viz.md`): uma série em destaque e as outras neutras, rampa de luminosidade do acento | **Nunca só a cor** (`DESIGN.md`): cada série tem textura ou traço e marcador próprios, a legenda usa a mesma forma, e o gráfico se lê em preto e branco (o PDF pode sair assim). O tijolo não entra, e `tinta` e `nota` têm luminância quase igual, então só a textura as separa |
| O3 | Hallmark: marcadores só em pontos anotados | Marcador em todo ponto das linhas, porque a forma é o que distingue as séries sem depender da cor |
| O4 | Hallmark: hero só com título, uma frase e ações | No P6 o formulário é a ação, em forma de trabalho (Impeccable, Persuade: "a ação na sua forma de trabalho"); título de 6 palavras, uma frase de 9, e o botão Simular visível a 1280 por 800 |
| O5 | `PRODUCT.md` e C4 (#13): nenhum número de exemplo em página pública até o motor gerá-lo | O P6 nasce vazio. O resultado só aparece depois de o visitante digitar e simular (no protótipo, com o cálculo ilustrativo, avisado no controle do protótipo no topo). O estado `?simular=resultado` serve só para revisar a tela |
| O6 | `GLOSSARY.md` lista "projeção" em `_Avoid_` da Simulação, e a história 66 e a tela R5 dizem "projeção" | Termo próprio, **Projeção da Empresa**, definido no glossário como a soma do catálogo; Simulação continua sendo o cálculo de uma operação. Entraram também Cenário, Carga atual e Simulador da Reforma |
| O7 | A história 64 compara a carga atual com a projetada, mas nenhuma tabela da Receita dá a carga atual (depende de regime, UF e Item) | A **carga atual é informada pelo contador** e o produto não a presume; sem ela a tela diz que não há o que comparar (princípio 4). É decisão de produto nova, a aprovar |
| O8 | A arquitetura de informação não diz que Plano tem Cenários e Projeção | Cenário salvo conta como uma Simulação do mês (como a avulsa, Q13); comparar, Projeção e PDF não contam; R1 é parte da Simulação. Suposição, a aprovar |
| O9 | A #13 deixou os limites do Simulador público para cá | Decididos e justificados em `prototipos-onda2.md` (até 3 linhas, enquadramento em lista de quatro, sem NCM, NBS nem IA, transição com Versão e premissas, sem memória de cálculo, base legal por dispositivo, PDF nem Conta, 10 Simulações por hora por navegador) |
| O10 | O PDF no tema escuro | Sempre em papel claro (`data-tema="claro"` na folha): é um documento Read para o cliente final, que pode imprimir |

## Decisões do orquestrador

O Douglas delegou as decisões de design ao orquestrador. **Decidido pelo orquestrador**, na revisão do PR #97, todas aprovadas como propostas:

| # | Decisão |
|---|---|
| O9 | Limites do Simulador público como estão: até 3 linhas, quatro enquadramentos, transição de 2026 a 2033 com Versão das tabelas e premissas, sem memória de cálculo, base legal por dispositivo, PDF nem Conta, 10 Simulações por hora por navegador |
| O7 | A carga atual é informada pelo contador; o produto não a presume |
| O8 | Salvar um Cenário conta como uma Simulação do mês; comparar, Projeção e PDF não contam |
| O1 | As regras de gráficos entram no `DESIGN.md` (seção Gráficos, feita neste PR) |

Os demais conflitos (O2 a O6 e O10) seguem como propostos e sem objeção. O critério "Aprovação do Douglas" da #17 continua com ele.

## Pendências e o que não foi verificado

- **Medida de abuso do limite por hora:** as 10 Simulações por hora foram aprovadas como suposição, sem dado de uso.
- **Nenhum número é real**: cronograma 2026 a 2033, alíquotas de referência por UF, reduções por cClassTrib e carga atual de exemplo são inventados e não foram conferidos contra a LC 214/2025 nem a Receita. A reconciliação que existe é interna: 2033 da Simulação 0005 reproduz CBS e IBS do resultado da onda 1 (teste).
- **Compensação do recolhimento de teste de 2026, créditos, Imposto Seletivo, regimes especiais e Simples Nacional** ficam fora da transição e a tela diz isso em "Não cobre".
- **Impressão e PDF**: a prévia usa `window.print()` e `@media print`; não foi impressa em papel nem em preto e branco, e a paginação de tabela longa não foi exercitada (o PDF da Projeção mostra os 10 maiores Itens e remete à planilha).
- **Gráficos**: sem dica flutuante nem seleção de ponto (a tabela traz cada número); com mais de oito categorias, valores negativos ou séries sem variação não foram exercitados; linhas de Cenários quase iguais se sobrepõem e a tabela de diferenças cobre.
- **Fluxos simulados no navegador**: motor, exportação e limite por hora são estado local e `setTimeout`; nada persiste.
- **Não usados**: leitores de tela, toque real, Firefox, Safari, Edge, impressão e PDF reais. A regressão visual roda só em Chromium, em Linux, com movimento reduzido; as telas da onda 1 que ganharam a aba "Transição" (E3, I1p, I2b, S4) ficaram dentro da tolerância de 0,2% das imagens existentes, que não foram regravadas.
