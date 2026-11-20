# Revisão cruzada dos protótipos da onda 1 (issue #15)

As telas (`apps/web/app`, `componentes/telas`, `componentes/painel`, `componentes/itens`) e os componentes novos são do Impeccable; a revisão é dupla, como a #15 pede:

- **Impeccable** (`audit`): `impeccable detect` sobre `app`, `componentes`, `dominio` e `prototipo` (regex, 116 arquivos) e sobre sete rotas renderizadas (Empresas atendidas, Itens com painel, Resultado da Simulação, Comparar Versões, Plano e uso, Entrar, Contas e Planos) a 1280 e a 390 px, claro; mais as cinco dimensões de `audit.md` lidas contra o código e as capturas.
- **Hallmark** (`sloplint.mjs --scope app` estático nas pastas de tela e de rota; `--render --scope app --url` em dez rotas: Entrar, Empresas, Itens com painel, Simulação, Comparar Simulação, Tabela, Comparar Versões, Plano e uso, Contas e Planos, Avisos).

**Limites:** quem construiu é quem revisou; não é uma revisão independente (mesmo limite das #12 e #14). O tier de render do Hallmark e o `detect` por URL rodam só no esquema claro e em parte das rotas; o escuro é coberto pelo axe (todas as telas e estados), pelo contraste dos tokens e pela regressão visual. Leitores de tela (NVDA, VoiceOver), toque real e navegadores além do Chromium não foram usados. Nenhuma das ferramentas substitui a aprovação do Douglas.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | axe (158 de 171 telas) | `label-content-name-mismatch` (WCAG 2.5.3): o seletor de Empresa, o uso do Plano e os menus tinham `aria-label` que não continha o texto visível | O nome acessível vem do conteúdo; o complemento ("trocar de Empresa atendida", "plano e uso") entra em texto só para leitor de tela |
| 2 | Teste de teclado | `Botao asChild` quebrava com "Slot failed to slot onto its children" (o ícone de carregando era um segundo filho) | Com `asChild` o ícone não é renderizado |
| 3 | Teste (CNPJ) | Dois CNPJs de exemplo tinham dígito verificador inválido | Corrigidos; teste unitário valida todos os CNPJs dos dados ilustrativos |
| 4 | Teste de teclado | Contêiner do menu aberto recebia foco sem anel (o Radix põe `outline: none` em linha) | Anel de 2 px do sistema com `!`, em `MenuSuspenso` |
| 5 | Hallmark FAIL 56 | Dois `thead` com `sticky top: 0` na mesma tela (Comparar Versões, Contas e Planos) | A região só gruda o cabeçalho quando rola na vertical (`alturaMaxima`); sem isso `sticky` era ruído |
| 6 | Hallmark WARN F25 | Tabelas abrem com 2 a 4 colunas fora da tela a 375 px | A #14 deixou a decisão para o protótipo: a coluna que nomeia a linha fica fixa à esquerda no celular (`max-sm`), a tabela rola dentro da região focável |
| 7 | Hallmark e render | `Tecla` de atalho dentro de botões ocupava linha no celular, onde não há teclado | `TeclaDeTela` some abaixo de `sm`; o atalho segue em `aria-keyshortcuts` e na lista (`?`) |
| 8 | Render | CNPJ e números quebravam de linha dentro da célula a 390 px | `whitespace-nowrap` nas colunas de número e código |
| 9 | Impeccable detect | Linha de 91 caracteres ao lado do botão do portal do assinante em Plano e uso | `max-w-prose` |
| 10 | Documento | Conta "Pro" por padrão no painel, para a carteira ter mais de 1 Empresa atendida; os estados do Gratuito ficam em `?simular=` | Registrado em `prototipos-onda1.md` |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 26a e REFLEX 26b (estático) | "Sem `:focus-visible`, `:active`, `:disabled`" em `painel-do-item.tsx` e `acesso.tsx` | Falso positivo por arquivo, como na #14: o anel de 2 px está em `tokens.css` para todo elemento, e `:active` e `:disabled` estão nos componentes base. O teste de teclado confere o anel |
| 2 | Hallmark REFLEX 49b | Link de nome de Empresa, de Item e de base legal quebra em 2 a 4 linhas a 320, 768 e 1024 px | É nome e citação dentro de coluna estreita: `nowrap` empurraria a página para rolagem horizontal, que é pior |
| 3 | Hallmark WARN F25 (palavras escondidas) | "160 palavras mostradas a 1440 px ficam escondidas no celular" em Itens | No celular o painel do Item ocupa o lugar da lista (decisão D6 da #14, `PainelMestreDetalhe`); a lista volta com "Voltar à lista" |
| 4 | Hallmark FAIL 20 (carimbo) | Carimbo do Hallmark na primeira linha do CSS | O Conferai não é construção do Hallmark (C1, #13, #14) |
| 5 | Impeccable (reduced motion) | "Não matar movimento com 0,01 ms global" | `DESIGN.md`, Movimento, fixa a regra; estado nunca depende de movimento (texto "Carregando", `aria-busy`, contagem) |
| 6 | Impeccable (craft floor) | Cartão com raio generoso e sombra | Direção A: cantos em esquadro, plano por padrão; nenhuma tela tem cartão |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção. O Douglas pode reverter qualquer uma.

| # | Conflito | Decisão |
|---|---|---|
| P1 | `DESIGN.md` pede densidade padrão de 36 px no painel e a landing usa "confortável" no `body` | A densidade confortável saiu do `body` e foi para um contêiner de `(publico)`; painel e acesso ficam com 36 px, e os portais (paleta, menus, diálogos) herdam os 36 px. Preferências (C5) liga a confortável no painel |
| P2 | A arquitetura de informação lista Transição e Auditorias como abas da Empresa atendida, e o D8 manda mostrar a Auditoria com marca Pro no Gratuito | As abas só existem quando a tela existe (ondas 2 e 3): o protótipo mostra Visão geral, Itens, Simulações e Dados. `NavegacaoAbas` já suporta `recursoPro` (história no Ladle) para o D8 entrar com a onda 3 |
| P3 | A paleta deveria oferecer "Exportar" (4.2) | Não prototipado na paleta: Exportar é o menu `Shift+E` das telas com resultado (Itens, Simulações, Resultado). Dispará-lo por um evento global é decisão de implementação |
| P4 | Limite de Classificações bloqueia "criar e classificar" Itens (6.3) | Só pedir a Classificação e Classificar todos ficam bloqueados; Novo Item e Importar continuam, porque o limite do Plano é de Empresas, Classificações e Simulações, não de Itens. Importar não gasta Classificações (13.3) |
| P5 | A #16 decidiu que o Gratuito consulta só a Versão vigente | Em T1, T2, T3, T4 e T5 o estado "Plano Gratuito" (`?simular=limite`) mostra só a Versão vigente, desabilita a troca de Versão, a consulta por data e a comparação, e explica. `/precos` ganhou a linha "Histórico de Versões das tabelas: Não inclui" na coluna do Gratuito |
| P6 | O pagamento pendente aparece "em todo o painel" (17, 4.4) | A faixa vem do shell, só no protótipo (`?simular=pagamento-pendente`); na integração, da Assinatura da Conta |
| P7 | D9 da #14 deixou o desfazer de "Excluir Item" e a confirmação inline para as telas | Excluir Item desfaz por 8 segundos sem diálogo (Itens, painel e marcados); revogar Conta de teste tem confirmação inline com motivo obrigatório. Excluir Conta usa o diálogo destrutivo com digitação (7.5) |
| P8 | O Item deveria abrir "em página inteira" abaixo de 60 rem (4.1) | O painel substitui a lista na mesma rota (comportamento de `PainelMestreDetalhe`, D6 da #14) e a página inteira `/itens/:itemId` existe e é a mesma informação na mesma ordem |
| P9 | Q8: o `Ctrl/⌘ K` pode colidir com a barra de endereço no Windows e no Linux | Interceptado em `keydown` na janela, testado em Chromium; Firefox e Edge seguem como risco a verificar |

## Pendências e o que não foi verificado

- **Política de Itens repetidos e limites de tamanho e de linhas na importação** (13.3, pendência 4): o protótipo mostra uma linha rejeitada por "item repetido" como exemplo, sem regra decidida.
- **Critério de "tabelas possivelmente desatualizadas"** (7.7): o protótipo usa a última sincronização de 12/11/2026 e a faixa sem bloquear nada.
- **Dados ilustrativos**: nenhum CNPJ, Item, NCM, cClassTrib, norma, alíquota (9% e 18% de CBS e IBS na Versão T-0042, 17,7% de IBS na T-0043), valor ou Conta é real e nada foi conferido contra a Receita. Os números de exemplo ("60 Itens, 14 sugeridos, 3 a revisar") valem para protótipo interno (C4, #13) e nunca para página pública.
- **Fluxos simulados no navegador**: IA, worker, motor, Stripe, fonte de CNPJ, e-mail e exportação são `setTimeout` e estado local; nada persiste.
- **Não usados**: leitores de tela, toque real, Firefox, Safari, Edge, impressão e PDF. A regressão visual roda só em Chromium, em Linux, com movimento reduzido.
- Pós-aprovação do Douglas: a aprovação continua pendente (critério de aceite da #15).
