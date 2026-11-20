# Revisão cruzada do protótipo do app (issue #19)

Cobre o app `apps/app` (`app-onda4.md`): M1 a M9, no iPhone e no Android, claro e escuro. É o segundo PR da #19; as telas web têm a sua revisão em `revisao-cruzada-prototipos-onda4.md`. O app é do Impeccable (a ADR 0006 lhe dá produto, tokens e app); a revisão é dupla, no padrão da #15:

- **Impeccable** `audit` na variante nativa (`audit.native`, cinco dimensões contra `ios.md` e `android.md`, lidas no código e nas capturas) e `critique` sobre as capturas. O `impeccable detect` é de web; rodei-o sobre a exportação do Expo web em 390 por 844 e 412 por 915 px nas seis telas de maior uso (Entrar, Itens, Item, Simulação, Avisos, Conta) e ele não achou nada, o que **não** vale como auditoria nativa.
- **Hallmark** `sloplint.mjs --render --scope app --url` sobre a exportação do Expo web (Entrar, Itens, Item, Resultado da Simulação, Conta). `--scope app` estático não se aplica: ele lê CSS e a pasta `apps/app` não tem.
- **axe** (WCAG 2.0, 2.1 e 2.2, A e AA) em 17 telas, nos dois aparelhos e nos dois temas (68 combinações); fluxos de toque e teclado por Playwright; regressão do tema escuro e do contraste do rótulo do botão primário. Tudo em `apps/app/scripts/verificar.mjs`.

**Limites:** quem construiu é quem revisou. **Nenhum aparelho, simulador ou emulador foi usado**: tudo foi no Expo web, em Chromium, com a área segura simulada. A `ios.md` e a `android.md` pedem capturas do Simulador e do emulador; elas ficam pendentes. VoiceOver, TalkBack, tipo dinâmico, escala de fonte do Android, gestos, teclado e desempenho não foram testados. O axe vê o DOM do React Native Web, não a árvore de acessibilidade nativa. O Douglas precisa aprovar.

## Audit nativo do Impeccable

| # | Dimensão | Nota | Achado principal |
|---|---|---|---|
| 1 | Acessibilidade | 3 | Todo controle tem papel e nome; alvos de 48 pt; axe limpo; nome vem do texto visível (2.5.3); filtros são `radio` com `aria-checked`; contagens e estados em texto. Falta VoiceOver, TalkBack e tipo dinâmico medidos |
| 2 | Desempenho | 3 | Empresas, Itens e Tabelas usam `FlatList`; as demais telas são curtas. Nada medido (arranque, rolagem) |
| 3 | Aparência e tema | 3 | Todas as cores vêm de variáveis dos tokens nos dois temas; nenhuma cor solta. Sem Cor Dinâmica no Android 12+ (a direção é a marca, não o papel de parede); sem variantes de alto contraste do sistema |
| 4 | Conformidade com a plataforma | 2 | Estrutura certa (abas de baixo, pilha, voltar do sistema, Apple só no iPhone, área segura). Mas o cabeçalho, o filtro por estado e a folha de baixo são **desenhados em JS**, não os controles nativos, e os ícones são SVG, não SF Symbols nem Material Symbols |
| 5 | Adaptatividade | 2 | Só celular em retrato: conteúdo limitado a 36 rem, sem barra lateral no iPad nem trilho no Android, sem desenho de paisagem; o teclado só conta com `automaticallyAdjustKeyboardInsets` |
| **Total** | | **13/20** | Aceitável para protótipo. A nota baixa é de conformidade e adaptatividade: o desenho nativo vem na construção, com `NativeTabs`, cabeçalhos do `Stack` e `formSheet` |

**Veredito de conformidade (começa por aqui):** lê como app, não como site, na estrutura; **ainda não** como app nativo nos controles. Violações: (1) cabeçalho com título grande e seta desenhados à mão, sem a barra de navegação do sistema (no aparelho: `Stack` com título grande no iOS e barra do Material no Android); (2) `Filtros` é uma fileira de botões, não um controle segmentado do iOS nem chips do Material; (3) a folha de Corrigir não arrasta para fechar; (4) ícones de SVG; (5) botão da Apple sem o glifo oficial, que as diretrizes da Apple exigem.

## Crítica do Impeccable (`critique`)

- **O que funciona**: o Item abre com estado, base legal e Versão na primeira dobra e o botão de confirmar fixo, como pede o princípio 1; o selo de estado tem ícone, rótulo e moldura (a Confirmada com a dupla); o aviso "Sem internet" diz o que continua funcionando; a Conta não tem nenhum caminho para comprar.
- **Prioridade 1**: o rodapé fixo do Item, com dois botões e a barra de abas, ocupa cerca de 240 pt de 844 e deixa a justificativa e o texto da base legal para a rolagem. A rastreabilidade continua na primeira dobra, mas a base legal citada sai dela. Alternativa: uma fileira só ("Confirmar" e "Corrigir" lado a lado). Mantido: dois botões empilhados têm alvo maior e o primário ocupa a largura toda.
- **Prioridade 2**: na lista de Itens os seis filtros passam da largura e "Afetados por nova Versão" fica fora da tela. A rolagem horizontal é o padrão do Material para chips, mas esconde um filtro que importa. Pendente de entrevista.
- **Persona, contador no ônibus**: confirma uma Classificação em três toques (Itens, Item, Confirmar) com a base legal à vista. Simular sem sinal funciona e diz isso.
- **Persona, usuário de VoiceOver**: cada linha de lista é lida como "link", com o texto visível; o selo de estado é lido em texto. A leitura da barra de abas e do emblema de avisos não foi ouvida.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | Captura (nem o axe pegou) | O rótulo do botão primário **sumia**: o texto levava `text-tinta` do estilo e `text-acao-texto` do botão, e a ordem do CSS escolhia a tinta sobre a tinta | `T` só aplica a cor padrão quando quem usa não passa a sua; o `verificar` confere que o texto do primário difere do fundo nos dois temas |
| 2 | Captura (sem o axe) | O tema escuro **não seguia o sistema** no navegador: o NativeWind, com `darkMode: "class"`, ficava no claro; as capturas "escuras" saíam claras | `setColorScheme("system")` na abertura; a escolha Sistema, Claro ou Escuro em Conta fica no estado; o `verificar` confere o papel `#f6f2e9` e `#1b1714` |
| 3 | axe, `label-content-name-mismatch` (WCAG 2.5.3), em várias telas | O `aria-label` das linhas de lista não continha o texto visível ("Ver os Itens, 12" contra "12 Itens") | O nome acessível vem do conteúdo; `Linha` deixou de aceitar rótulo. Mesmo achado da #15 |
| 4 | axe, `aria-required-attr`, em várias telas | Filtros com `role="radio"` sem `aria-checked` | `role="radio"` e `aria-checked` direto no `Pressable` |
| 5 | Impeccable `critique` | "Entrar com a Apple" e "Entrar" eram dois primários na mesma tela | Os dois provedores são secundários (a HIG de Entrar com a Apple permite o estilo de contorno); o primário é Entrar, um por tela (The One Ink Rule) |
| 6 | Captura | O `Switch` do React Native Web saía com polegar verde padrão (`#009688`), fora dos tokens | `activeThumbColor` com o papel; no aparelho vale `thumbColor` |
| 7 | Captura a 1440 px | O conteúdo esticava em tela larga | Coluna limitada a 36 rem e centralizada |
| 8 | Biome | A regra de texto cru do React Native não conhecia o componente `T` | `biome.json` com `skip` para `T` e `Aviso`, só em `apps/app` |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 73 (Item, Itens, Resultado), 1440 px | "Texto pintado sob outro elemento" | O texto que o Hallmark acha coberto está abaixo da dobra de uma lista que rola por trás do rodapé fixo e da barra de abas, opacos; nunca aparece coberto. Mesma classe do achado 2 da revisão das telas web (região que rola) |
| 2 | Hallmark FAIL 20 (carimbo) | Carimbo do Hallmark | O Conferai não é construção do Hallmark (C1, #13) |
| 3 | Impeccable (Cor Dinâmica, Android) | Derivar o esquema do papel de parede | A direção A é papel e tinta, a marca; a cor do sistema competiria com a identidade. Registrado em "Conflitos" |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção, **menos onde a plataforma tem regra de toque ou de acesso**. O Douglas pode reverter qualquer uma.

| # | Conflito | Decisão |
|---|---|---|
| A1 | `DESIGN.md` pede alvo de 24 px e controle de 36 px; HIG pede 44 pt e Material 48 dp | **48 em tudo que se toca** (`min-h-12`). O celular não tem a densidade do painel |
| A2 | `DESIGN.md` diz "sem pílula em controle de tamanho normal" e "sem sombra em cartão"; o Material marca a aba ativa com uma pílula | A pílula (`pleno`) só no **indicador da aba ativa no Android**, que é um indicador pequeno (o `DESIGN.md` o permite). Sombra só na folha de baixo, que flutua |
| A3 | `DESIGN.md` diz nada abaixo de 14 px em leitura e 12 em lugar nenhum; o rótulo da aba do sistema é pequeno | Rótulo das abas em **12**, o piso; todo o resto em 14 ou mais. No aparelho, o tipo dinâmico e a escala de fonte (sp) o aumentam |
| A4 | HIG e Material pedem SF Symbols e Material Symbols; o web tem um conjunto SVG próprio | **SVG nos dois, no protótipo** (mesmas silhuetas de estado do web, para o estado nunca depender só de cor). No aparelho, abas e navegação trocam pelos símbolos do sistema; as silhuetas de estado da Classificação ficam, porque são da marca |
| A5 | Material 3 sugere Cor Dinâmica; a marca é papel e tinta | Sem Cor Dinâmica: tema estático, claro e escuro, nos tokens |
| A6 | A Apple exige o botão e o glifo oficiais de Entrar com a Apple; o protótipo tem só texto | Botão de contorno e texto "Entrar com a Apple"; **o glifo oficial entra na construção** |
| A7 | O app tem título serifado (Literata) nas telas de topo; a regra "Serif Stays In Documents" diz que dentro do painel o título é Atkinson | Igual ao painel web, que usa Literata no `h1` da tela (título de página). Aqui só nas telas de topo, em linha nas de detalhe |
| A8 | Plataforma `web` do `PRODUCT.md` contra um app nativo | Produto `web`; o app é uma segunda superfície `adaptive` (`app-onda4.md`, "Decisão de plataforma") |
| A9 | A spec 96 diz "confirmar ou revisar Classificações pelo app"; a arquitetura de informação diz "corrigir" em M5 | Confirmar, Reabrir, "Manter confirmada, revisada na Versão X" e Corrigir por **lista de alternativas**; escolher qualquer código fica na web |

## Pendências e o que não foi verificado

- As de `app-onda4.md`: regras das lojas sobre o texto da Assinatura, exclusão de Conta, sincronização, ícones de sistema, tablets, Corrigir.
- **Capturas do Simulador do iOS e do emulador do Android**, VoiceOver, TalkBack, tipo dinâmico e escala de fonte, gestos de voltar, teclado e desempenho: não verificados.
- **Dados ilustrativos**: nada foi conferido contra a Receita; as contas de `dados/simulacao.ts` são do protótipo, o app real chama o `motor`.
- A aprovação do Douglas continua pendente (critério de aceite da #19).
