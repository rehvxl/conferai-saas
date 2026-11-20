# Protótipos das telas da onda 2

Issue #17, etapa "protótipos de telas" da trilha do ADR 0006, para o Simulador da Reforma (histórias 63 a 69). Mesmo padrão da onda 1 (`prototipos-onda1.md`): **rotas reais** do `apps/web`, construídas com os componentes de `componentes/ui` e os tokens, com dados ilustrativos e tipados atrás da mesma fonte (`dominio/fonte.ts`). Nenhum backend. Estrutura de informação e rotas vêm de `arquitetura-informacao.md` (R1 a R5, P6, seção 6.11); a forma, do `DESIGN.md`. A revisão cruzada e as decisões de conflito estão em `revisao-cruzada-prototipos-onda2.md`.

Para navegar: `pnpm --filter @conferai/web dev` e abrir `/prototipos`, que agora lista os grupos "Transição da reforma" e "Simulador público" com os estados de cada tela (`?simular=`).

## Telas

| Tela | Rota | Histórias | Estados (`?simular=`) |
|---|---|---|---|
| R1 Transição de uma Simulação | `/empresas/:empresaId/simulacoes/:simulacaoId?visao=transicao` (nova aba "Transição" do Resultado) | 63, 64, 67, 68 | carregando, erro, desatualizadas; sem carga atual informada (`s_0001`), Versão anterior (`s_0003`) |
| R1r Relatório para PDF | `.../simulacoes/:simulacaoId/relatorio` | 68 | carregando, erro |
| R2 Transição, Cenários | `/empresas/:empresaId/transicao` (nova aba "Transição" da Empresa atendida) | 65 | carregando, vazio, erro, limite, desatualizadas |
| R3 Cenário | `.../transicao/cenarios/:cenarioId` (`novo` monta um) | 65, 67 | carregando, erro-motor, limite, desatualizadas; sem Itens (`novo`), com Itens sugeridos (`c_0004`) |
| R4 Comparar Cenários | `.../transicao/comparar?ids=a,b[,c]` | 65, 67, 68 | carregando, vazio (menos de dois), erro, desatualizadas |
| R4r Relatório para PDF | `.../transicao/comparar/relatorio?ids=` | 68 | carregando, erro |
| R5 Projeção da Empresa | `.../transicao/projecao` | 66, 67, 68 | carregando, vazio, erro, desatualizadas; Empresa sem catálogo (`e_1y9z3k`) |
| R5r Relatório para PDF | `.../transicao/projecao/relatorio` | 68 | carregando, erro |
| P6 Simulador público | `/simulador` (público, sem Conta) | 69 | com resultado, carregando, erro-motor, limite |

Nova navegação: aba "Transição" em `AbasDaEmpresa`, com duas visões ("Cenários" e "Projeção da Empresa", `NavegacaoAbas`); aba "Transição" ao lado de Resultado e Memória de cálculo na Simulação; "Simulador" no cabeçalho e no rodapé públicos; grupo "Transição da reforma" na lista de atalhos (`?`).

## O que cada tela mostra

- **A tabela vem primeiro e o gráfico a repete** (6.11, 67). Toda tela com gráfico tem, antes dele, a tabela ano a ano de 2026 a 2033 com CBS, IBS, tributos atuais que restam, carga total e diferença sobre o antes; o gráfico fecha com "O gráfico repete a tabela desta tela". O gráfico é para apresentar ao cliente, nunca a única forma de ler o dado.
- **Antes e depois (64).** A **carga atual** (PIS, Cofins e IPI; ICMS e ISS, em % do valor) é **informada pelo contador**: ela depende do regime, da UF e do Item, e o produto não a presume (princípio 4). Com ela, a tabela ganha a linha "Antes", a coluna "Tributos atuais que restam" e a diferença; o resultado recalcula a cada digitação. Sem ela, a tela diz "Sem carga atual informada, não há o que comparar" e mostra só CBS e IBS.
- **Bloco de rastreabilidade na primeira dobra** de R1, R3, R4 e R5, e no rodapé de cada folha dos PDFs: Versão das tabelas, base legal (do cClassTrib de cada Item), cronograma da Versão, Classificações usadas.
- **Item apenas sugerido** entra nos Cenários e na Projeção com o aviso de dependência (4 e 59), como na Simulação. Na Projeção, Itens sem Classificação e sem volume ficam de fora e a tela diz quantos, com o link para classificar.
- **Premissas e "Não cobre"** em toda tela de resultado: a operação repetida em cada ano sem correção de valores, e o que não entra (créditos, compensação do recolhimento de teste de 2026, Imposto Seletivo, regimes especiais, Simples Nacional).
- **Exportar (`Shift+E`)**: PDF e planilha, como nas telas da onda 1. O PDF abre a prévia do relatório.

## Relatório e PDF (68)

Documento em modo Read, direção A: folhas A4 (210 por 297 mm) com o nome do escritório e o CRC no cabeçalho de cada página, o bloco de rastreabilidade no rodapé de cada página ("Página 1 de 2") e título em Literata. Decisões:

- **O PDF é sempre em papel claro**, qualquer que seja o tema da tela (`data-tema="claro"` em cada folha); a prévia no tema escuro mostra a folha clara sobre fundo escuro, como papel.
- **Tabela compacta no PDF** (`compacta`): valores sem "R$" (a unidade vai no cabeçalho), títulos curtos e sem percentual nas diferenças, para caber nos 696 px úteis da folha sem rolar (um teste confere).
- **Gráficos sobrevivem ao preto e branco**: textura e traço, não só cor (ver Gráficos).
- **No protótipo o arquivo sai por `window.print()`** com `@media print` (A4, uma folha por página, nada do painel). Na integração o servidor gera o PDF com o mesmo conteúdo. Fonte, impressão em preto e branco e paginação real de tabela longa não foram testadas em impressora.

## Gráficos

`componentes/ui/grafico.tsx`, com história "Componentes/Gráficos" no Ladle (barras empilhadas, linhas, estados da região) e conferência de axe, teclado e regressão visual do catálogo. O `DESIGN.md` não tinha seção de gráficos; o que ele já fixa (plano, tipográfico, sem donut nem KPI decorativo, cor que fala pouco, tabular à direita, pares de contraste de 3:1 para gráfico) vira estas regras, que entraram no `DESIGN.md` (seção Gráficos) depois da aprovação do orquestrador:

1. **Forma pelo dado.** Partes de um todo ao longo do tempo: barras empilhadas, com linha tracejada para o "antes". Série por Cenário: linhas, no máximo três, num só eixo (nunca dois eixos). Mais que isso é tabela. Nada de pizza, donut ou medidor.
2. **Nunca só a cor.** Cada série tem textura (sólido, hachura diagonal, pontos) ou traço (contínuo, tracejado, pontilhado) e marcador (círculo, quadrado, triângulo) próprios, e a legenda usa exatamente a mesma forma. A cor vem dos tokens (`tinta`, `nota`, `grafite`, `painel`, `borda`) e troca com o tema. O tijolo não entra.
3. **Base em zero**, grade de 1 px em `divisor` (4 ou 5 linhas), eixo de base em `borda`, sem sombra, sem gradiente, sem 3D.
4. **Texto de eixo em 14 px, mono tabular.** O SVG é desenhado na largura real do contêiner (sem `viewBox` escalando), para o texto não encolher no celular; abaixo de 46 px por faixa o ano vira os dois últimos dígitos.
5. **Acessível.** `figure` com `figcaption` (título e unidade), `role="img"` com resumo em texto, legenda em HTML, tabela equivalente na tela. O desenho é `aria-hidden`.
6. **Valores escritos são o texto decimal do motor**; `Number(...)` só posiciona as marcas.
7. **Sem movimento nem interação**: o gráfico não anima e não tem dica flutuante, porque a tabela já traz cada número. Se o produto precisar de seleção de ponto, é decisão nova.

## Simulador público (P6): limites e o porquê

A #13 deixou para cá "o que o Simulador público limita (uso, campos, se mostra base legal e memória de cálculo, o que o cadastro libera)". Decisão do design, por delegação do Douglas; ele pode reverter qualquer item.

| Eixo | Decisão | Por quê |
|---|---|---|
| Conta e dados | Sem Conta, sem salvar, sem histórico. Nada do que o visitante digita é guardado; o servidor calcula e descarta. | É a promessa do "sem Conta" (história 69) e evita dado fiscal de quem não aceitou termos. Também afasta a LGPD de um recurso gratuito. |
| Entrada | Até **3 linhas** de valor, cada uma com um **enquadramento escolhido numa lista de quatro** (alíquota padrão, redução de 60%, redução de 30%, alíquota zero), mais a UF de destino e, opcionalmente, a carga atual. | Sem NCM, NBS nem IA: a Classificação com IA é o que custa dinheiro e é o diferencial do produto (`PRODUCT.md`). Três linhas dão a sensação de mix sem substituir o Cenário. |
| Saída | CBS e IBS **ano a ano de 2026 a 2033**, em tabela e gráfico, com o "antes" quando o visitante informa a carga atual. É a experiência que o visitante vem provar. | A transição é a pergunta que o contador faz primeiro; Item e base legal por dispositivo são o que o cadastro acrescenta. |
| Rastreabilidade | Mostra a **Versão das tabelas**, o enquadramento (dito "escolhido por você"), a norma (LC 214/2025) sem o dispositivo, o cronograma e as premissas. Não mostra **memória de cálculo** nem **base legal por dispositivo**, que dependem da Classificação. | Princípio 1: resultado sem fonte é defeito, então a Versão e a norma ficam. Princípio 3: o aviso de responsabilidade aparece ("a decisão e a responsabilidade por ele são do profissional"). |
| Fora | Imposto Seletivo, regimes especiais (Diferimento, Suspensão, Compra governamental), Empresas atendidas, Cenários, Projeção, PDF e planilha, histórico de Versões. | Cada um é o motivo para se cadastrar, e a página os lista sem pedir nada. |
| Uso | **10 Simulações por hora por navegador** (limite de abuso, não cota); acima disso a tela diz o limite e oferece o Plano Gratuito. | Protege o motor contra raspagem sem exigir Conta. O número é suposição a validar. |
| Cadastro | Um convite só, no fim do resultado e numa faixa de fechamento: "Guardar numa Empresa atendida, no Plano Gratuito" e "Começar no Plano Gratuito". O Gratuito segue com 1 Empresa atendida, 20 Classificações e 20 Simulações por mês, sem cartão. | Persuade com ferramenta: a ferramenta é a prova; o primário da página é o próprio "Simular". |
| Números na página pública | A página nasce **vazia** ("O resultado aparece aqui, com a Versão das tabelas e as premissas"). Nenhum número de exemplo aparece sem o visitante pedir (C4 da #13). O estado `?simular=resultado` existe só no protótipo, para revisar a tela. | O resultado vem do motor com o que o visitante digitou; antes de o motor existir, o protótipo calcula com dados ilustrativos e o controle do protótipo diz isso no alto da página. |

Modo: **Persuade, construído com o Hallmark** sobre o `DESIGN.md` travado (sem tema do catálogo; mesmos waivers do carimbo da landing). Estrutura: o `h1` ("A transição até 2033, ano a ano.") e uma frase na primeira dobra, e o formulário, que é o produto em uso, ao lado; resultado abaixo; "O que esta página não inclui" em duas listas; faixa de cadastro. Densidade confortável (44 px) como as outras páginas públicas.

## Cenário no domínio

O `GLOSSARY.md` ganhou **Cenário**, **Projeção da Empresa**, **Carga atual** e **Simulador da Reforma** (a arquitetura de informação, seção 12, deixava a decisão para o Douglas antes de virarem nome em interface). "Projeção" continua em `_Avoid_` da Simulação, porque Simulação é o cálculo de uma operação; a Projeção da Empresa é outra coisa (a soma do catálogo). Salvar um Cenário conta como uma Simulação do mês (consistente com Q13, as avulsas); comparar, a Projeção e o PDF não contam. É suposição registrada, não decisão de produto.

## Como ligar o backend sem refazer a interface

1. **`dominio/fonte.ts` ganhou** `listarCenarios`, `obterCenario`, `itensDoCatalogoParaCenario`, `projetarCenario`, `obterTransicaoDaSimulacao`, `obterCargaAtualDaSimulacao` e `obterProjecaoDaEmpresa`. Mesma regra: cada uma vira chamada ao cliente tipado.
2. **Porta de cálculo.** As telas que recalculam enquanto o contador digita (premissas da Simulação, Cenário, Projeção, Simulador público) chamam `calcularTransicao` de `dominio/projecao.ts`, que hoje delega à calculadora do protótipo (`dominio/ilustrativo/cronograma.ts`, com cronograma, alíquotas por UF e reduções **inventados**, não conferidos contra a LC 214/2025). Na integração vira chamada assíncrona ao motor, com pausa na digitação, com a mesma entrada (`EntradaDeTransicao`) e saída (`Transicao`). Os textos decimais já são os do motor: ninguém usa `number` para dinheiro; o arredondamento do protótipo é HALF_EVEN por número publicado, como o ADR 0007.
3. **O que sai:** `dominio/ilustrativo/cenarios.ts` e `cronograma.ts`, o estado `?simular=resultado` do Simulador público, o `setTimeout` que faz as vezes do motor e o controle do protótipo no topo do P6.
4. **O PDF** deixa de usar `window.print()` e passa a vir do servidor com o conteúdo de `DocumentoDoRelatorio`.

## Verificação

- `pnpm --filter @conferai/web prototipos:testar`: `next build` e Playwright. As telas novas entram pelo manifesto `prototipo/rotas.ts` e ganham **axe** (WCAG 2.0, 2.1 e 2.2, A e AA) nos dois temas a 1280 e a 390 px, mais a conferência de que nada passa da borda da janela no celular.
- **Teclado** (`prototipos.teclado.spec.ts`): carga atual na R1 (recálculo, "Informe 0 se não houver", "Sem carga atual informada"), `Shift+E` e o PDF, `x` e `Shift+C` para comparar na R2, o Cenário (volume muda a base, `Ctrl/⌘ Enter` salva, nome obrigatório, volume inválido, limite do Plano), UF da Projeção, relatórios que cabem na folha, e o Simulador público (valor vazio, Enter, foco no resultado, no máximo três linhas, limite por hora).
- **Regressão visual** (Docker, Linux x64): R1, R3c, R4, R5 e R1r nos dois temas a 1280; R1 e R4 a 390; P6 com resultado nos dois temas e a 390. Imagens novas ou mudadas: `pnpm --filter @conferai/web prototipos:visual atualizar` e revisão do diff. As telas da onda 1 que ganharam a aba "Transição" (E3, I1p, I2b, S4, por compartilharem o cabeçalho da Empresa) ficaram dentro da tolerância de 0,2% das imagens existentes, que não foram regravadas.
- `pnpm --filter @conferai/web test`: 14 testes novos de `projecao` (cronograma, UF, redução, soma de linhas arredondadas, HALF_EVEN, e a reconciliação com a onda 1: 2033 da Simulação 0005 reproduz CBS e IBS do resultado).

## O que não foi verificado

- **Nenhum número é real**: cronograma, alíquotas de referência por UF, reduções e a carga atual de exemplo são inventados; nada foi conferido contra a LC 214/2025 nem a Receita.
- Impressão e PDF reais, em preto e branco ou em papel; leitores de tela; toque real; Firefox, Safari e Edge.
- Os gráficos com mais de oito categorias, com valores negativos ou com séries sem variação (as linhas se sobrepõem quando os Cenários são quase iguais; a tabela de diferenças cobre isso).
- A suposição de 10 Simulações por hora e a de que salvar um Cenário conta como Simulação não têm decisão do Douglas.
