# Revisão cruzada da landing e dos preços (issue #16)

Páginas `/` (P1) e `/precos` (P2) em `apps/web`, construídas com o Hallmark (v2.0.0, `.claude/skills/hallmark`) sobre o `DESIGN.md` como sistema travado (marca Carimbo, tokens de `packages/ui-tokens`), e revisadas pelo Impeccable (`critique` e `audit`), cada um rodado por um agente de contexto limpo, sem edição. Modo das duas superfícies: Persuade (`PRODUCT.md`). Onde as duas skills ou a revisão contrariam a direção aprovada, **prevalece a direção** e a decisão está registrada abaixo.

## O que foi rodado

- **Hallmark, `sloplint --render --url`** em `/` e `/precos` com o servidor de desenvolvimento, mais o tier estático em `apps/web/app` e `apps/web/componentes`; larguras 320, 375, 414, 768, 1024, 1280, 1440 e 1920 px, esquema claro. Resultado final: **0 FAIL** (Floor), 0 REFLEX sem resposta, 0 WARN sem resposta, 3 waivers e 2 WARN dispensados, todos no carimbo de `apps/web/app/globals.css` com o motivo.
- **axe-core 4.14.1** (`pnpm --filter @conferai/web a11y`, com o servidor no ar): `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` e `best-practice`, em `/` e `/precos`, claro e escuro, a 320, 375, 768, 1280 e 1920 px: **nenhuma violação**.
- **Impeccable `critique`** (placar 20 de 28) e **`audit`** (16 de 20, veredito de integridade: passa; o detector do Impeccable não achou nada nas duas rotas nem nos fontes).
- Escuro: o render do Hallmark roda só no esquema claro (limite já registrado em `revisao-cruzada-tokens.md`); o escuro foi conferido por captura em 1440 e 375 px, pelo axe (que inclui `color-contrast`) e pelo teste de contraste dos tokens.
- **Limite:** quem construiu é o mesmo agente que aplicou as correções; os dois relatórios do Impeccable vieram de agentes separados, mas o Hallmark foi rodado por quem construiu.

## Hallmark: o que valeu e o que foi dispensado

| Gate | Tratamento |
|---|---|
| 65 (papel quente, serifa e tijolo) | **Waiver** no carimbo: a direção A, aprovada pelo Douglas (issues #9, #11 e #12, PR #68), fixa esse conjunto no `DESIGN.md`. |
| 78 (título de seção abaixo de 40 px) | **Waiver**: o display de 2,4 rem (38,4 px) é o teto do sistema travado. O `h2` das páginas públicas usa o título de página de 1,7 rem; o `h1` usa o display. |
| 44c (hero fora da dobra cheia) | **Waiver** só em `/precos`: postura Banner, título e uma frase, com os Planos logo abaixo. A landing usa a postura Stage e passa. |
| 58 (palavras por tela), `/` e `/precos` | **Dispensado** (WARN de 86 e 94 palavras): a janela reúne listas de rótulo e valor (o bloco de rastreabilidade, os dois Planos), que o contador de palavras conta como prosa. Os FAIL de 101 a 123 palavras foram cortados até virar WARN (frases mais curtas, estado Divergente fora da landing, declaração fundida na seção de estados). |
| 77 (poucas seções em `/precos`) | **Dispensado**: página utilitária em Banner, com título, dois Planos, perguntas e fecho. |
| 20, 34, 26b, 73 | Corrigidos (carimbo no CSS, `overflow-x: clip` repetido no CSS da página, estados de botão em `globals.css`, link de pular fora da tela por transformação em vez de `sr-only`). |

Sem tema do catálogo: o `DESIGN.md` é o sistema; nenhum tema do Hallmark foi sorteado nem aplicado, e o scaffold (`tokens.css`, `base.css`) não foi gerado, porque os tokens vêm de `@conferai/ui-tokens`.

## Impeccable: aceitos e aplicados

| # | Achado | Correção |
|---|---|---|
| 1 | Critique P1: o hero não diz o que o produto é (sem "contadores", CBS ou IBS na primeira dobra) | Frase do hero: "Classificação e Simulação de CBS e IBS para contadores, com base legal." (a Versão das tabelas aparece no bloco ao lado) |
| 2 | Critique P2: dois botões primários na primeira dobra (cabeçalho e hero), contra a regra "One Ink" | Botão do cabeçalho passou a secundário nas duas páginas; o rótulo é um só ("Começar no Plano Gratuito", e "Cadastrar" abaixo de 640 px) |
| 3 | Critique P2 e audit P2: o exemplo do hero parece dado esquecido e o leitor de tela o lê como dado | A legenda "Exemplo da forma, com valores de preenchimento." passou para o **topo** da figura (primeira coisa lida e vista) |
| 4 | Critique P2: selos sem a moldura na seção de estados, enquanto o hero a usa | `SeloComMoldura` (Confirmada com moldura dupla, Sugerida tracejada) usado nas duas seções; mesma margem nos três estados, o que também alinha a linha "Estado" entre as colunas |
| 5 | Critique P2: FAQ com termo fora do glossário ("avulsas"), "teste automático" ambíguo e resposta apontando para tela inexistente; faltava "de onde vêm as tabelas" | "avulsas" saiu, a frase é "Não há teste do Pro nem plano anual", e a pergunta sobre uso do mês foi trocada por "De onde vêm as tabelas?", com o que o `PRODUCT.md` já afirma |
| 6 | Critique P3: botão da faixa de preços no meio na landing e à direita em `/precos` | Alinhado à direita nos dois |
| 7 | Critique P3: Gratuito e Pro separados só por espaço no celular | Filete entre os Planos abaixo de 768 px |
| 8 | Audit P2: sem `metadataBase` nem Open Graph | `metadataBase` (`conferai.com.br`, domínio do `PRODUCT.md`), `siteName`, `locale` e `type`. Sem imagem de compartilhamento: nenhuma foi desenhada |
| 9 | Critique P1 e audit P1, parte: links do rodapé para `/termos` e `/privacidade` sem texto | **Removidos** do rodapé até as páginas P3 e P4 existirem (o texto jurídico é do Douglas; `PRODUCT.md`, Evidence on Hand) |
| 10 | Audit P3: rótulo do cabeçalho fora do glossário ("Começar") | Ver 2 |

## Impeccable: recusados

| # | Achado | Por que recusado |
|---|---|---|
| 1 | P1 dos dois: `/cadastro`, `/entrar`, `/termos` e `/privacidade` dão 404 | A tarefa pede a ação de cadastro apontando para `/cadastro` ainda inexistente, e `/entrar` é a tela A4 do mapa. As telas A1 a A4 são de outra issue. **Pendência para antes de publicar**: sem elas, todo o objetivo da página ("começar no Gratuito") falha. |
| 2 | P1: colapsar os três "A definir" do Pro em uma legenda e tirar a ação de assinar | Superado pela decisão 2 abaixo: os limites do Pro foram decididos e substituíram os "A definir". A ação de assinar fica (decidida em Q2, PR #67); o botão é secundário e leva ao cadastro, pois não há assinatura sem Conta. |
| 3 | P3: remover o `min-height` do hero da landing e alinhar ao topo | A postura Stage do Hallmark pede o hero preenchendo a primeira tela, e o display não pode crescer (teto do `DESIGN.md`). Prevalece o Hallmark como construtor; o vazio acima e abaixo é o preço do teto tipográfico. |
| 4 | P3: reagrupar as cinco tarefas em duas faixas mais fortes | Pergunta de produto ao Douglas (Impeccable a deixou aberta); a lista segue a ordem de tarefas do `PRODUCT.md`. |
| 5 | P3: zero cortado do Atkinson em "20" no texto corrido | É o desenho legível escolhido na tipografia aprovada (Atkinson Hyperlegible Next). |
| 6 | P2 do audit: preload de fontes e métrica de fallback (`size-adjust`) | Trocaria a forma de carregar as fontes definida no `DESIGN.md` (`@fontsource-variable`); é otimização para a etapa de infraestrutura, com medição em rede real. Trocar Literata `opsz` por `wght` (economia de cerca de 58 KB) contrariaria o eixo `opsz` da tipografia. |
| 7 | P3 do audit: cabeçalho cortado abaixo de 270 px | Abaixo do critério WCAG de reflow (320 px); a 320 px passa. |
| 8 | P3 do audit: respiro entre o título e os Planos em `/precos` (128 px) | Os 128 px atendem ao gate 59 do Hallmark (120 px entre seções); reduzi-los trocaria um REFLEX por outro. |
| 9 | Audit P3: o preço a 2,4 rem em mono "não está na escala" | Dentro do teto aprovado, mas é um uso novo: registrado em `DESIGN.md` (seção "Páginas públicas") para valer como decisão, e não como desvio. |

## Decisões do orquestrador sobre o PR #75

Dadas por delegação do Douglas, depois desta revisão.

| # | Decisão | O que mudou |
|---|---|---|
| 1 | CTAs para `/cadastro` e `/entrar` em 404 estão aceitos: nada vai ao ar antes da infraestrutura, e as telas vêm nas issues #20 e #21. | Recusado 1 acima vira decisão; sem mudança de código. |
| 2 | **Limites do Pro decididos:** Empresas atendidas ilimitadas, 1.000 Classificações com IA por mês, Simulações ilimitadas e histórico completo de Versões das tabelas, R$ 99 por mês. Gratuito segue com 1 Empresa atendida, 20 Classificações e 20 Simulações por mês. | `/precos` mostra os limites no lugar de "a definir"; `PRODUCT.md` e a pendência 1 da arquitetura de informação foram atualizados. A spec (#1) traz só o custo estimado de 1.000 Classificações e o preço aproximado do Pro; os números vêm desta decisão. O histórico de Versões aparece só na coluna do Pro, porque a decisão não diz o que o Gratuito tem. |
| 3 | A lista de cinco tarefas fica como está. | Recusado 4 vira decisão. |
| 4 | Preço em mono a 2,4 rem e `h2` a 1,7 rem confirmados. | Seção "Páginas públicas" do `DESIGN.md` vale como decisão. |
| 5 | Títulos de cerca de 52 px do Hallmark recusados: vale o teto do `DESIGN.md`. | Waiver 78 (C1 abaixo) confirmado. |

## Conflitos entre as skills, e a decisão

| # | Conflito | Decisão |
|---|---|---|
| C1 | Hallmark exige título de seção de cerca de 52 px (gate 78); `DESIGN.md` limita o display a 38,4 px | Prevalece o `DESIGN.md`, travado. Waiver 78 no carimbo. |
| C2 | Hallmark pede o hero preenchendo a tela; Impeccable, tirar o vazio | Prevalece o Hallmark na landing (recusado 3); em `/precos`, Banner. |
| C3 | Hallmark, controle de 44 a 52 px; `DESIGN.md`, 36 px | As páginas públicas usam a densidade "confortável" do próprio `DESIGN.md` (44 px, `data-densidade="confortavel"` no `body`); o painel segue com 36 px. |
| C4 | Hallmark exige tema do catálogo ou custom; `DESIGN.md` é sistema travado | Carimbo `theme: custom (pinned by DESIGN.md)`; nenhum tema sorteado. |
| C5 | Hallmark proíbe "métrica inventada", e o bloco de rastreabilidade precisa de valores | Valores de preenchimento declarados (`AAAA-MM-DD`, `0000.00.00`, `000000`), com a legenda de exemplo no topo; nada do exemplo do `PRODUCT.md` (cClassTrib 200034). |

## Defeito achado no caminho: `ui-tokens`

`tokens.css` declarava `--espaco-0.5`: ponto não é válido em nome de propriedade CSS e o Next (Turbopack) **recusava o arquivo**, então nenhuma página do `apps/web` renderizava (o Ladle, que usa outro pipeline, aceitava). Corrigido no gerador (`--espaco-0-5`), `tokens.css` regenerado e teste novo que exige nomes válidos. Nenhum arquivo do repositório usava o nome antigo.

## O que não foi verificado

- Esquema escuro no render do Hallmark (só claro); conferido por captura, axe e contraste de tokens.
- `next build` de produção foi rodado (ver PR); fontes por rede lenta, `prefers-contrast` e Lighthouse não.
- Leitor de tela real (VoiceOver, NVDA): só as regras do axe.
- A amostra do hero **não é saída do motor**: o motor ainda não gera Classificação. Quando gerar (e a avaliação com Itens reais rodar), trocar os valores de preenchimento por uma Classificação real conferida contra a tabela da Versão exibida e tirar a marca de exemplo.
- Ausências que a página não pode fabricar e que seguem em aberto: razão social e contato do rodapé, texto de termos e de privacidade, qualquer métrica, depoimento ou logo de cliente.
- O verbo "conferir" ficou fora da copy (pendência registrada no `PRODUCT.md`); a copy usa "confirmar".


## Landing rica, colorize e overdrive (2026-11-20)

Pedido do Douglas: a landing mostrava pouco do que a onda 1 entrega. Direções escolhidas por ele: "Documento vivo" (overdrive) e "paleta atual, mais ousada" (colorize).

- **Feito:** hero com Classificação real do motor; cena de rolagem do Item (sem Classificação, Sugerida pela regra, Confirmada com carimbo), com a faixa na cor do estado; trilha do trabalho em quatro grupos (carteira, Classificação, Simulação, tabelas); faixa em tinta sobre avisos de nova Versão; faixa de aviso sobre os limites declarados e os estados; "Em desenvolvimento" (Simulador da Reforma, Auditoria, API, app); fecho com Gratuito e Pro.
- **Verificado:** axe (`pnpm --filter @conferai/web a11y`) sem violação em `/` e `/precos`, claro e escuro, 320 a 1920 px; capturas em 1440 (claro e escuro) e 390 px, sem rolagem horizontal.
- **Hallmark `sloplint --render`:** gate 27 corrigido (movimento reduzido); 58 (palavras por tela) segue em FAIL a 1440 px, cerca de 130 palavras na janela que junta o fim do hero e o começo da cena, porque o contador lê as listas de rótulo e valor do documento como prosa. **Prevalece o pedido do Douglas** (página rica em informação); os textos foram enxugados ao mínimo que ainda diz o que cada coisa faz. 77 (faixas finas) dispensado no CSS: declaração em tinta com o aviso ao lado, e o fecho com a ação.
- **Não feito:** critique do Impeccable em contexto limpo e teste com contadores.

## Edição do dia (2026-11-20, segunda rodada)

O Douglas recusou as versões com "cara de IA" (bloco de cor, cartão branco, selos em pílula, paletas genéricas) e o carimbo literal em 3D. Caminho escolhido: referência de mundo real. Protótipos em `/prototipos/motion` (editorial, interface, automação, edição do dia); escolhida a edição do dia, que virou a landing.

- **Verificado:** axe sem violação em `/` e `/precos` (claro e escuro, 320 a 1920 px); capturas a 1440 e 390 px sem rolagem horizontal; movimento reduzido mostra tudo pronto.
- **Achado de produto ao montar a vitrine:** a base legal do cClassTrib 200003 saía como art. 409, § 2º (vigente só em 2027) no lugar do art. 125; corrigido na `onda-1`. A citação da regra sem o trecho do corpus ficou na issue #114.
- **Não feito:** revisão do Impeccable em contexto limpo e teste com contadores; a licença OFL de Newsreader e Courier Prime vem do Google Fonts, sem leitura do arquivo de licença.
