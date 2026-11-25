# Revisão final de design: painel da onda 1 (web)

Issue #86, recorte **painel web da onda 1**. Revisor independente (não construiu as telas), em 2026-11-21, contra `PRODUCT.md`, `DESIGN.md`, `docs/design/arquitetura-informacao.md` (7.2) e `GLOSSARY.md`. Modo das superfícies: **Operate**. Nada de overdrive aqui.

> ⚠️ **Execução em contexto único.** O `critique` do Impeccable pede duas avaliações isoladas (A: design; B: detector). Este revisor roda como subagente, e a regra do ambiente proíbe abrir subagentes; por isso A foi feita e registrada antes de abrir o resultado do detector, na mesma sessão. Não houve sobreposição de navegador ([Human] tab) nem live-server.

## Resumo

| Avaliação | Placar | Faixa |
|---|---|---|
| `critique` (Nielsen, 10 heurísticas) | **28/40** | Bom |
| `audit` (5 dimensões técnicas) | **15/20** | Bom |
| axe-core (WCAG 2.0 a 2.2 A/AA), 34 rotas × 1440 claro/escuro + 390 claro | **0 violações** | — |
| `impeccable detect` no código do painel (134 arquivos) | **0 achados** | — |
| `impeccable detect` por URL | 1: `cream-palette` | falso positivo: decisão da direção A (`DESIGN.md`) |
| `sloplint --render` (Hallmark) | 1 FAIL, 2 REFLEX | ver "Hallmark" abaixo |

**Veredito.** O sistema é coerente e próprio: papel e tinta, serifa só em título, mono tabular nos códigos, selos de estado com ícone, rótulo e cor, carimbo duplo só na Confirmada, foco de 2 px em azul-nota a 2 px de deslocamento, paleta `Ctrl/⌘ K` sóbria. Nada nele parece tema padrão de shadcn. Os problemas sérios **não são de estilo**: são de **rastreabilidade e de verdade** (protótipo anunciado sobre dados reais, UUID no lugar da Versão das tabelas, fórmula do motor em camelCase, trecho de lei contaminado) e de **celular** (a tabela corta justamente o estado e os valores). São 7 P1, 17 P2 e 10 P3 (a faixa de protótipo conta uma vez, embora apareça em três superfícies).

### Heurísticas (critique)

| # | Heurística | Nota | Questão principal |
|---|---|---|---|
| 1 | Visibilidade do estado | 3 | Uso do Plano sempre na barra; estados 7.2 existem. O carregando é genérico (barras iguais). |
| 2 | Correspondência com o mundo real | 2 | Memória de cálculo em camelCase do motor; Versão como UUID na lista; NCM "Outros" sem hierarquia. |
| 3 | Controle e liberdade | 3 | `Esc` fecha painel e paleta e devolve o foco; Reabrir; Voltar à lista no celular. |
| 4 | Consistência | 3 | Sublinhado na barra superior ora é "tela atual", ora é "menu"; dois primários na tela de Itens com painel aberto. |
| 5 | Prevenção de erro | 3 | Limite do Plano bloqueia no ponto de uso e diz o porquê; ações desabilitadas com borda tracejada. |
| 6 | Reconhecer em vez de lembrar | 3 | Atalhos à mostra nos botões, `?` abre a lista de atalhos. |
| 7 | Flexibilidade e eficiência | 3 | Paleta, `g s`, `/`, `n`, `i`, `c`, `e`; mas `j`/`k` só funcionam depois de focar uma linha. |
| 8 | Estética e minimalismo | 3 | Sóbrio; o painel do Item repete estado e base legal duas vezes. |
| 9 | Recuperar de erro | 3 | Erro por região com "Tentar de novo" e dados que ficam; 404 claro. |
| 10 | Ajuda e documentação | 2 | Pouca ajuda contextual (o que é "a revisar", o que significa "por regra"). |
| | **Total** | **28/40** | **Bom** |

### Dimensões (audit)

| # | Dimensão | Nota | Achado principal |
|---|---|---|---|
| 1 | Acessibilidade | 3 | axe limpo, foco visível, pular para o conteúdo, `aria-current`. No celular o estado da Classificação fica fora da área visível da tabela. |
| 2 | Desempenho | 3 | Telas em 0,6 a 1,3 s no `next dev`; sem animação cara. Não medido em produção. |
| 3 | Tema | 4 | Claro e escuro completos, tokens em tudo, `color-scheme` e superfícies do navegador temadas. |
| 4 | Responsivo | 2 | Sem rolagem horizontal da página, mas 5 tabelas escondem colunas essenciais em 390 px. |
| 5 | Integridade | 3 | Controles de protótipo vazando em telas integradas; identificador técnico exposto. |
| | **Total** | **15/20** | **Bom** |

## Achados por superfície

Convenção: **onde** (rota; arquivo:linha quando localizado), **problema**, **por que importa ao contador**, **correção** (com *sistêmico*, *token* ou *componente* quando for o caso). Capturas em `/tmp/revisao-painel/<tela>-<d|m>-<light|dark>.png`.

### Transversal (todas as telas do painel)

**[P1] Faixa "Protótipo com dados ilustrativos, nenhum é real" sobre dados reais.**
Onde: Visão geral (`/empresas/[id]`, `app/(painel)/empresas/[empresaId]/page.tsx:43`), Avisos (`app/(painel)/avisos/page.tsx:24`), Admin Contas (`app/(painel)/admin/contas/page.tsx:60`). A Simulação avulsa já faz certo (`app/(painel)/simulacao/page.tsx:46`: `{!integrada && …}`).
Problema: com a API integrada, a tela diz que nada é real e oferece links "Carregando, Vazio, Erro" que trocam o estado da tela.
Por que importa: o produto inteiro vende "isto é verificável". Uma faixa que diz "nenhum é real" em cima da carteira do contador destrói a confiança no resultado e na base legal ao lado.
Correção (*componente*): `ControlesPrototipo` só renderiza quando `!apiIntegrada()`; melhor ainda, o próprio componente faz essa checagem, para nenhuma tela nova esquecer.

**[P2] Sublinhado com dois significados na barra superior.**
Onde: `componentes/painel/painel-shell.tsx:27` (classe dos links), 230 a 265.
Problema: "Empresas atendidas" e "Tabelas" ficam sublinhados quando são a tela atual; "Avulsas" e "Conta" estão sempre sublinhados em azul-nota porque são gatilhos de menu. Em `/classificacao` "Avulsas" parece a tela atual por acaso, e em `/empresas` parece haver três telas atuais.
Por que importa: a localização é o que o contador procura ao trocar de Empresa e de seção dezenas de vezes por dia.
Correção (*componente*): gatilhos de menu sem sublinhado, em `tinta`, com o chevron; tela atual com um filete inferior de 2 px (o mesmo das abas da Empresa), não sublinhado de link.

**[P2] Rótulo duplicado no selo de Versão.**
Onde: `componentes/ui/selo-versao-tabelas.tsx:25`. Aparece como "Versão das tabelas Versão 00, 09/11/2026" na Visão geral, em Nova Simulação ("…que será usada: Versão das tabelas Versão 00…") e na Tabela NCM.
Por que importa: ruído no dado mais importante do produto; lê-se como erro.
Correção (*componente*): prop `comRotulo` (padrão falso quando o contexto já rotula), ou o rótulo vira `sr-only` quando há rótulo visível ao lado.

**[P3] Estado vazio desalinhado da grade.**
Onde: `componentes/ui/estado-regiao.tsx:68` (`p-6`). Visto em Comparar Versões e em Avisos: o título do vazio começa 24 px para dentro da coluna da página.
Correção (*componente*): `py-6` sem padding lateral, ou o mesmo `px` da região.

### Empresas atendidas (lista e nova)

**[P2] No celular, a coluna de pendências some.** Em 390 px aparecem Razão social e CNPJ; Regime fica pela metade e Pendências fora da tela. A pendência é o motivo da tela (6.1: "ver onde há trabalho pendente").
Correção (*sistêmico*, ver Itens): abaixo de 640 px, linha em duas camadas (razão social e pendência; CNPJ e regime em legenda).

**[P3] Paginação desabilitada com uma página.** "Página 1 de 1" com Anterior e Próxima tracejados. Esconder a paginação quando há uma página só (`componentes/ui/paginacao.tsx`). Vale para Itens, Tabelas e Admin.

Preservar: o aviso de limite no ponto de uso, com o motivo e "Ler, editar e exportar continuam"; a ação primária indisponível com borda tracejada em vez de opacidade.

### Empresa: Visão geral

**[P1]** A faixa de protótipo (transversal) está aqui.

**[P3] Selo de Versão com borda em "Últimas Simulações".** Um selo contornado numa linha de lista vira um botão falso. Usar texto em mono, sem moldura, como no bloco de rastreabilidade.

Preservar: regiões independentes (pendências e Simulações carregam e falham sozinhas, o catálogo continua), o erro com "Os dados abaixo continuam".

### Empresa: Itens, com o painel do Item

**[P1] Coluna "Versão das tabelas" mostra o UUID** (`e557397a-d65a-49ed-8a78-b9426f89e054`).
Onde: `componentes/telas/itens.tsx:338` usa `i.classificacao?.versao.id`. O próprio projeto já tem `nomeDaVersao()` em `componentes/ui/selo-versao-tabelas.tsx:7` ("o rótulo é o nome que a pessoa lê quando o id é técnico").
Por que importa: princípio 1, rastreabilidade. O contador não consegue dizer ao cliente qual Versão gerou a Classificação, e a coluna come 300 px da tabela.
Correção: `celula: (i) => i.classificacao ? nomeDaVersao(i.classificacao.versao) : ""`. Procurar outros `versao.id` em células (o mesmo padrão pode repetir em Simulações e Admin).

**[P1] O painel do Item não acompanha a rolagem da lista.**
Onde: `componentes/ui/mestre-detalhe.tsx:64`, a `section` não é `sticky` e recebe `focus()` (linha 40).
Problema: com 300 Itens, abrir o Item da linha 200 renderiza o painel no topo da coluna; o `focus()` rola a página até ele e a lista perde o lugar. Com 10 Itens de exemplo isso não aparece.
Por que importa: tarefa 1, classificar em volume. Cada Item aberto custa reencontrar a linha.
Correção (*componente*): em `lg`, painel `sticky top-4 max-h-[calc(100dvh-2rem)] overflow-auto self-start`, e `focus({ preventScroll: true })`.

**[P1] Trecho de base legal contaminado.**
Onde: painel do Papel higiênico 12 rolos (sugerida, por regra), citação de LC 214/2025, art. 136: o trecho termina em "…classificações da NCM/SH. Seção IX Dos Produtos Agropecuários, Aquícolas, Pesqueiros, Florestais e Extrativistas Vegetais In Natura".
Por que importa: a citação é a prova que o contador mostra ao cliente e ao fisco. O título da seção seguinte colado ao artigo é um erro factual dentro do bloco de rastreabilidade.
Correção: na extração do corpus (`apps/api/src/corpus/`), cortar o trecho no próximo cabeçalho estrutural (Seção, Capítulo, Título). É dado, não tela; registro aqui porque aparece na tela.

**[P2] `j`/`k` não fazem nada até uma linha ter foco.**
Onde: `componentes/ui/tabela.tsx:131` (`aoTeclar` está na `tr`). Ao abrir a tela, `j` não faz nada; para chegar à primeira linha com Tab são uns 20 passos (barra, abas, botões, filtros, busca).
Correção (*componente*): atalho de página `j` que foca a linha ativa (ou a primeira) quando o foco está no `body`. E, com o painel aberto, `j`/`k` trocam o Item do painel (hoje é `Esc`, `j`, `Enter`).

**[P2] O painel do Item repete o estado e a base legal.**
Onde: `componentes/itens/painel-do-item.tsx:137` (selo) e 210 a 218 (bloco e citação). O selo Confirmada aparece no alto e de novo no bloco; o link "Tabela cClassTrib 200003, Art. 125" aparece no bloco e de novo sobre a citação.
Correção: manter o estado só no bloco de rastreabilidade (é a assinatura) e o link só no bloco; a citação vem logo abaixo, sem repetir o título.

**[P2] Aviso de "não pode ser excluído" mostrado antes de qualquer tentativa.**
Onde: `componentes/itens/painel-do-item.tsx:127`. Duas linhas de texto acima do estado, em todo Item confirmado.
Correção: mostrar ao tentar excluir (botão Excluir Item desabilitado com essa explicação no `title` ou na legenda), não no corpo do painel.

**[P2] Citação de "Art. 125" sem texto.** No Leite UHT a citação é só “Art. 125”, entre aspas. Uma citação vazia parece prova e não é. Quando não houver trecho, dizer "Trecho não disponível nesta Versão" (princípio 4), sem aspas.

**[P2] Dois botões primários na mesma tela.** Com o painel aberto, "Novo Item" (barra) e "Confirmar Classificação" (painel) são tinta cheia. Viola a One Ink Rule. Com o painel aberto, "Novo Item" passa a secundário.

**[P2] "A revisar" sem origem.** Na lista, as sugeridas dizem "por regra"; as "a revisar" (também sugeridas) não dizem a origem. `DESIGN.md`: "em lista, o selo vem com a origem quando sugerida". Correção em `componentes/telas/itens.tsx` (coluna Estado e origem).

**[P2] Frase de atalhos quebrada no celular.**
Onde: `componentes/telas/itens.tsx:487-491`. No celular as teclas somem e fica "O estado vem sempre em texto, com a origem. movem, abre o Item no painel, marca."
Correção: esconder a frase inteira no toque (`max-lg:hidden` ou `@media (hover: none)`), mantendo só "O estado vem sempre em texto, com a origem."

**[P1] Celular: a tabela de Itens corta o estado.** Em 390 px: Descrição, NCM, e "Estado e origem" pela metade; CST, cClassTrib e Versão fora. O estado é o dado que o contador vai checar no celular (PRODUCT: "confirmar uma Classificação").
Correção (*sistêmico*, componente `TabelaDensa`): abaixo de 640 px, cada linha vira um bloco de duas linhas (descrição e selo de estado; NCM e cClassTrib em mono, em legenda), sem rolagem horizontal. O `DESIGN.md` deixa essa decisão ao protótipo; ela precisa ser tomada.

**[P3] Botões fantasma recuados.** "Editar Item", "Voltar à lista" começam 16 px para dentro do texto da coluna (padding do botão). Compensar com margem negativa no variante fantasma quando é o primeiro item da linha (`componentes/ui/botao.tsx`).

Preservar: selos (círculo tracejado, triângulo, carimbo duplo), números à direita em mono, contagem por estado clicável com "A revisar é parte das sugeridas", o aviso da história 54 em legenda junto do Confirmar, a frase "Resposta única da tabela… sem IA".

### Empresa: importação de planilha

**[P2] Campo de arquivo nativo sem tema.** "Choose File / No file chosen" (o idioma acompanha o navegador; na captura, inglês) num campo sem a moldura do sistema (`componentes/ui/campo-arquivo.tsx`). Correção (*componente*): `input` oculto acessível com `label` estilizado como botão secundário, nome do arquivo em `texto-legenda`, e área de soltar.

**Não verificado:** o resultado da importação (`/itens/importar/[id]`): não havia importação na base de exemplo e enviar planilha mudaria os dados da Conta.

### Empresa: Simulações (lista, nova, resultado, memória, comparar)

**[P1] Memória de cálculo mostra a fórmula do motor em camelCase.**
Onde: `componentes/ui/memoria-calculo.tsx:59-61` (`e.expressao`). Ex.: `baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado`, `aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)`.
Por que importa: a memória existe para o contador explicar o número a quem não é do ramo (PRODUCT, tom "explicador"). Nome de variável do JAR não explica nada e parece erro.
Correção: dicionário de termos na camada de domínio (`baseCalculoInformada` → "base informada", `pRedutorCompraGov` → "redutor de compra governamental") e operadores em notação comum (−, ×, ÷), em `texto-codigo`. Manter a expressão original num `details` "Fórmula do motor" para quem audita.

**[P2] Total da memória quebra em duas linhas.** "R$" e "0,00" empilhados na coluna Valor (`memoria-calculo.tsx:76`). Correção: `whitespace-nowrap` no total.

**[P2] Resultado sem o valor da operação.** A tabela do resultado mostra CBS, IBS e IS, mas não a base (R$ 6.588,00 só aparece na memória). Incluir "Valor da operação" antes dos tributos.

**[P1] Celular: o resultado da Simulação esconde os valores.** Em 390 px, CBS, IBS e Imposto Seletivo ficam fora da tela; na memória, Base, Alíquota e Valor também. Simular no celular é uma das tarefas declaradas. Correção: mesmo padrão sistêmico de linha empilhada; na memória, etapa numa linha e valores numa linha abaixo, à direita.

**[P3] Erro de Simulação inexistente perde o contexto.** O 404 é centralizado na tela, sem as abas da Empresa, ao contrário do resto do painel (alinhado à esquerda). Usar o layout da seção.

Preservar: bloco de rastreabilidade na primeira dobra com a régua de 64 px, "Classificações usadas: 1 confirmada", um só número grande por tela, Refazer explicando que a original não muda.

### Classificação avulsa

Sem achado relevante na tela vazia. **[P3]** A ajuda "Esta consulta consome uma Classificação do mês" poderia trazer o saldo ("10 de 20 usadas"), já visível na barra. **Não verificado:** o resultado de uma Classificação avulsa (pedir consome limite real da Conta de exemplo).

### Tabelas (consulta NCM e cClassTrib, Versões, comparar)

**[P2] Descrição de NCM sem hierarquia.** A lista mostra só a folha: "Outros", "-- Reprodutores de raça pura", "Prenhes ou com cria ao pé". Sem a posição pai, "Outros" não diz nada.
Correção: mostrar a descrição da posição (4 dígitos) como linha de grupo, ou o caminho em `texto-legenda` abaixo da folha.

**[P2] Três controles para a mesma Versão.** "Versão das tabelas consultada" (selo), "Trocar de Versão" (select) e "Consultar como era em" (data + botão). O select já mostra a Versão; o selo é redundante. Juntar em um grupo: select de Versão e, ao lado, "ou a vigente em [data]".

**[P3] Coluna Código à direita, longe da descrição.** O código é identificador, não quantidade; à esquerda ele fica colado à descrição. A Tabular Rule fala de número para somar; vale registrar a exceção para código-chave na primeira coluna.

**[P3] Falha intermitente** "consulta às tabelas falhou" no console em `/tabelas/cclasstrib` e `/tabelas/ncm?busca=` (uma de quatro passagens, só no celular claro). A tela se recuperou; investigar.

Preservar: o vazio de Comparar ("Só há uma Versão… começa quando a Receita publicar a próxima"), que é exemplar de princípio 4.

### Avisos

**[P1]** Faixa de protótipo (transversal).

**[P2] Vazio tratado como vazio de filtro.** Onde: `componentes/telas/avisos.tsx:43-48`: sem nenhum aviso e com o filtro "Todos", a tela diz "Nenhum aviso neste filtro" e oferece "Limpar filtros". Correção: `visiveis.length === 0 && !haFiltro ? "vazio" : …`.

Preservar: a nota "Também avisamos onde você está trabalhando".

### Conta (dados, Plano e uso, LGPD)

**[P3] Números da tabela de Planos à esquerda.** "20", "1.000" em "O que cada Plano inclui" não seguem a Tabular Rule (à direita). `componentes/telas/conta.tsx`.

**[P3] "Você atingiu um limite do Plano" sem dizer qual.** Dizer "Empresas atendidas: 1 de 1" no título do aviso.

Preservar: medidores com rótulo e número, "Limite atingido" com ícone (não só cor), Excluir Conta em tela própria listando o que será apagado e o que acontece com a Assinatura.

### Admin (Contas e Planos, Uso e custo de IA)

**[P1]** Faixa de protótipo em Contas (transversal).

**[P2] Histórico de concessões vazio sem estado.** Onde: `componentes/telas/admin.tsx:201-215`. Só o cabeçalho da tabela, sem linha nem texto. Correção: `regiao` de vazio da `TabelaDensa` ("Nenhuma concessão nem revogação ainda").

Preservar: a explicação "Só o dono do produto vê esta tela…", custo em mono à direita.

## Transições

Hoje o painel só tem transição de cor de 100 ms (botões, abas, filtros), giro do ícone de carregando e pulso do esqueleto. Paleta, diálogos, menus, toasts e o painel do Item aparecem e somem sem movimento. Isso está correto como piso; o ganho é pequeno e funcional, e deve sair inteiro dos tokens já existentes (`--duracao-rapida` 100 ms, `--duracao-base` 160 ms, `--duracao-lenta` 280 ms, `--easing-saida` e `--easing-padrao`). O `prefers-reduced-motion` já zera as durações (verificado: `--duracao-base` = `.01ms`) e o conteúdo não depende de movimento para aparecer.

| Onde | Movimento | Duração e curva | Por quê |
|---|---|---|---|
| Paleta `Ctrl/⌘ K` (`paleta-comandos.tsx:124-125`) | Véu em opacidade; caixa em opacidade e `translateY(-4px)` → 0 | entrada 160 ms `saida`; saída 100 ms `padrao` | Liga a camada ao gesto sem atrasar a digitação (o input recebe foco no primeiro quadro). |
| Diálogo de confirmação (`dialogo-confirmacao.tsx:52-53`) | Véu em opacidade; caixa em opacidade e `scale(0.98)` → 1 | 160 ms `saida`; saída 100 ms | Diálogo interrompe; a entrada curta marca a interrupção. |
| Menus suspensos (`menu-suspenso.tsx:66`) | Opacidade e `translateY(-2px)` a partir do gatilho (`transform-origin` do Radix) | 100 ms `saida` | Menu é frequente; mais que 100 ms vira espera. |
| Painel do Item, desktop (`mestre-detalhe.tsx:53`) | Painel em opacidade e `translateX(8px)` → 0 ao abrir; **sem** animar a grade (largura das colunas troca de uma vez) | 160 ms `saida`; ao fechar, sem animação | Mostra de onde veio o detalhe. Animar `grid-template-columns` é largura: proibido pelo `DESIGN.md`. Ao trocar de Item com `j`/`k`, sem animação nenhuma. |
| Painel do Item, celular | Sem movimento; troca de tela | — | Página cheia; o deslizamento atrasaria a consulta. |
| Toasts (`toast-tarefa.tsx`) | Entrada `translateY(8px)` e opacidade; saída opacidade; arrastar para dispensar com `--radix-toast-swipe-move-x` | 160 ms `saida`; 100 ms | Chega sem sobressalto; o progresso já usa `transform` (correto). |
| Navegação entre telas e abas | **Nenhuma** transição de página. No máximo, a View Transitions API com cross-fade de 100 ms só na região do conteúdo, e só se não atrasar o primeiro quadro | 100 ms `padrao` | Operate: a troca de tela tem de ser instantânea. Recomendo não fazer. |
| Selo que muda de estado ao confirmar | Uma vez, a moldura dupla aparece com opacidade | 160 ms `saida` | Confirma o ato do profissional, o único momento que pede ênfase. |

Regras: só `opacity` e `transform`; nada de `transition: all`; nenhuma animação em foco (o anel aparece instantâneo); hover continua 100 ms. Implementar com as classes `data-[state=open]:` e `data-[state=closed]:` do Radix e keyframes em `globals.css` com as variáveis de token, sem nova dependência (`motion` e `gsap` são da landing).

## Skeleton por região

O componente atual (`componentes/ui/estado-regiao.tsx:31-48`) é sempre o mesmo: ícone girando, texto "Carregando…" e N barras de largura total, 36 px, com pulso. É um esqueleto genérico; não tem a forma do conteúdo. As telas integradas só mostram o `loading.tsx` de rota em três seções (Simulações, Tabelas, Simulação avulsa); Visão geral, Itens, Avisos e Admin só têm carregando no modo protótipo (`?simular=carregando`).

| Região | Estado atual | Recomendação | Por quê |
|---|---|---|---|
| Lista de Itens (`TabelaDensa`) | Sem `loading.tsx`; prop `regiao` com barras genéricas | **Skeleton** com cabeçalho real e linhas de 36 px: caixa de seleção, barra de descrição (60%), blocos estreitos à direita para NCM e cClassTrib, selo de 88 × 24 | Forma conhecida e estável; evita que a tabela "pule" ao chegar. |
| Painel do Item | Nenhum (abre com os dados ou não abre) | **Skeleton**: título, três pares rótulo/código, régua de 64 px e o bloco de rastreabilidade em duas colunas | É o detalhe mais lido; com `?item=` em link compartilhado, carrega sozinho. |
| Memória de cálculo | `loading.tsx` da seção: barras genéricas | **Skeleton** da tabela de etapas (rótulo em duas linhas, três colunas numéricas à direita) | Forma fixa; tabela longa. |
| Resultado da Simulação | Idem | **Skeleton** do bloco de rastreabilidade + tabela de Itens + totais; o número grande como bloco de 120 × 28 | Primeira dobra conhecida. |
| Empresas atendidas | Barras genéricas (protótipo) | **Skeleton** de tabela (4 colunas) | Forma conhecida. |
| Visão geral: pendências | Barras (protótipo) | **Indicador simples** ("Carregando pendências") | Número de linhas varia de 0 a 5; esqueleto com 3 linhas promete o que pode não vir. |
| Visão geral: últimas Simulações | Barras (protótipo) | **Skeleton** de até 5 linhas de lista | Lista curta e de forma fixa. |
| Tabelas oficiais (NCM, cClassTrib) | `tabelas/loading.tsx`, barras | **Skeleton** de tabela de 3 colunas, 20 linhas | Paginação fixa de 20. |
| Versões das tabelas e Comparar | Barras | **Indicador simples** | Lista curta; o diff tem forma variável. |
| Avisos | Barras (protótipo) | **Indicador simples** | Itens de altura variável. |
| Plano e uso | Nenhum | **Skeleton** dos três medidores | Forma fixa, três linhas. |
| Admin (Contas, Uso de IA) | Barras (protótipo) | **Skeleton** de tabela | Forma conhecida. |
| Classificação avulsa, depois de pedir | Não verificado | **Indicador com o que está fazendo** ("Consultando a tabela… pedindo à IA…") | Operação longa e variável (7.2: "operação longa mostra o que está fazendo"); esqueleto mentiria sobre o tempo. |
| Importação, Classificar todos | `FaixaTarefa`/toast com progresso | **Manter** o progresso com contagem (7.3) | Já é o padrão certo. |

Sistêmico: dar ao `EstadoRegiao` um `forma="tabela" | "bloco" | "lista"` (ou um `<EsqueletoTabela colunas={…}>` que lê as mesmas colunas da `TabelaDensa`), manter `role="status"` com o texto para leitor de tela e o pulso só em `motion-safe`. Mostrar o esqueleto só depois de ~150 ms, para resposta rápida não piscar.

## Hallmark (sloplint)

`sloplint --scope app --render` em 134 arquivos do painel: **1 FAIL (26a, "no :focus-visible styling anywhere") e 2 REFLEX (26b, `:active` e `:disabled`) em `componentes/telas/acesso.tsx`**. É falso positivo por arquivo: o foco vem de regra global em `tokens.css` (medido no navegador: `outline: 2px solid rgb(47,75,98)`, deslocamento 2 px), e `acesso.tsx` é tela de entrada, fora do painel. A renderização do sloplint não tem sessão: a URL `/empresas` caiu em `/entrar`, então o tier de render **não** avaliou o painel; o render do painel foi feito pelas capturas desta revisão.

## O que preservar

- O sistema tipográfico (Literata só em título, Atkinson na interface, JetBrains Mono tabular) e a regra sem caixa alta.
- Os quatro estados com silhueta própria, rótulo e cor, e o carimbo duplo exclusivo da Confirmada; legível no escuro.
- O bloco de rastreabilidade com a régua curta, sem caixa nem sombra.
- A paleta `Ctrl/⌘ K` com atalhos ao lado de cada destino e a legenda Enter, Shift Enter, Esc; `?` com a lista de atalhos; `g s` e afins.
- Teclas visíveis nos botões (`n`, `i`, `Shift C`, `Shift E`, `c`, `e`, `r`).
- Limite do Plano no ponto de uso, com motivo e "ler, editar e exportar continuam".
- Regiões independentes com erro local e "Tentar de novo".
- Pular para o conteúdo como primeiro Tab, foco devolvido ao gatilho ao fechar painel e paleta.
- Tema escuro completo, sem ajuste à mão em nenhuma tela vista.

## O que não foi verificado

- **Resultado da importação** e **resultado da Classificação avulsa**: exigiriam enviar planilha ou consumir limite real da Conta de exemplo.
- **Estados carregando e erro com a API integrada**: o Next renderiza no servidor e não há atraso injetável sem mexer no ambiente; os estados foram vistos pelo `?simular=` (Visão geral) e pelo 404 de Simulação inexistente. O `loading.tsx` de Simulações e Tabelas não foi capturado em trânsito.
- **Diálogos e toasts em uso real** (confirmação destrutiva, toast de tarefa): não provocados para não alterar dados.
- **Volume**: a base tem 10 Itens e 1 Simulação; o achado do painel não fixo (P1) vem da leitura do código, não de uma captura com 300 linhas.
- **Desempenho em produção** e **Lighthouse**: medido só o tempo de carga no `next dev`.
- **Leitor de tela real** (VoiceOver/NVDA) e **zoom de 200%**: só axe e navegação por Tab.
- **Toque real**: viewport de 390 px emulada no Chromium (Playwright), sem gesto sintetizado.
- O script da casa `scripts/axe.mjs` cobre só `/` e `/precos`; para o painel rodei o `@axe-core/playwright` com a sessão (34 rotas + 2 de admin, sem violações).
- Transição, Auditorias, Lotes, Chaves de API, Preferências em detalhe e as telas das ondas 2 a 4 ficaram fora do recorte.

Questões ao Douglas não foram feitas por este revisor (subagente sem canal de pergunta); as decisões abertas são: padrão de tabela no celular (linha empilhada) e se a navegação entre telas recebe ou não cross-fade.

## Decisões depois da revisão (orquestrador, 2026-11-21)

**Corrigido**

- P1, faixa "Protótipo com dados ilustrativos" sobre dados reais: escondida quando a API está ligada na Visão geral e em Avisos (Admin já escondia). As telas das ondas 2 a 4 (Transição, Auditorias, lotes, chaves de API, impacto T6) seguem com a faixa: são protótipos.
- P1, UUID na coluna "Versão das tabelas" de Itens: mostra o rótulo (`nomeDaVersao`).
- P1, painel do Item fora da tela: fixo ao lado da lista no desktop (`sticky`, com rolagem própria), e abrir não rola a página (`focus({ preventScroll })`). Entra com opacidade e 8 px (160 ms, `saida`); a grade não anima.
- P1, título de seção colado no art. 136: o fatiador do corpus separa CAPÍTULO, Seção e Subseção (rótulo e nome) do artigo anterior; e só aceita LIVRO, TÍTULO e ANEXO em maiúsculas (cortava o art. 125). Testes novos; recarregar o corpus em cada ambiente.
- P1, fórmula em camelCase na memória de cálculo: as variáveis da tabela da Receita aparecem em português, com ×, ÷ e −.
- P1, tabelas que cortam o essencial no celular: a `TabelaDensa` empilha as linhas abaixo de `sm` (primeira coluna como título, demais em "rótulo: valor"), com papéis de tabela explícitos; o cabeçalho vira a fileira de ordenação.
- P2, citação do Leite UHT só com "Art. 125": a Classificação por regra traz o caput do artigo do corpus (#114).
- P2, "Versão das tabelas Versão 00": o selo tira o "Versão" repetido.
- P2, "a revisar" sem origem: o selo diz a origem também na A revisar.
- P2, frase de atalhos sem as teclas no celular: a parte das teclas some abaixo de `sm`.
- P2, total da memória quebrado: sem quebra de linha.
- P2, "Nenhum aviso neste filtro" sem filtro escolhido: texto que vale para o filtro padrão (só não lidos).
- P2, histórico de concessões vazio: mensagem no lugar da tabela vazia.
- Transições: paleta (só entrada; a saída de 100 ms quebrava o teste de teclado), diálogos, menus, toasts e o painel do Item, com os tokens de movimento.
- Skeleton: o `EstadoRegiao` ganhou `forma` (tabela, bloco, lista, indicador), com exibição depois de 150 ms; ainda **sem uso nas rotas**. Um `loading.tsx` novo acima de página com `notFound()` faz o Next mandar a casca 200 antes do 404 (quebra o isolamento entre Contas), e o esqueleto `forma="tabela"` no `loading.tsx` de Tabelas deixava uma segunda cópia do erro no DOM quando a API não responde (6 e2e). Ficam para uma issue própria: esqueleto dentro das páginas (Suspense por região), não por rota.

**Adiado, com motivo**

- Sublinhado da barra superior com dois sentidos, dois primários com o painel aberto, repetição de estado e base legal no painel e aviso de exclusão antecipado, `j`/`k` só depois do foco, valor da operação no resultado da Simulação, posição pai de "Outros" na lista de NCM e campo de arquivo nativo: mudanças de interação e de arquitetura de informação que pedem protótipo próprio; ficam para a revisão da onda 2, quando essas telas ganham as novas seções.
- Resultado da importação e da Classificação avulsa, carregando e erro com a API integrada, leitor de tela real e Lighthouse: não verificados nesta rodada.
