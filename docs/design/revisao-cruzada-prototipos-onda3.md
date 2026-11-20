# Revisão cruzada dos protótipos da onda 3, Auditoria (issue #18)

As telas (`componentes/telas/auditoria*.tsx`, `auditorias.tsx`, `danfse.tsx`, `componentes/auditoria/`) e o componente novo (`SeloGravidade`) são do Impeccable; a revisão é dupla, como a #15 pede, no padrão de `revisao-cruzada-prototipos-onda1.md`:

- **Impeccable** `critique` (Avaliação A, design): feita por um **subagente isolado**, sem ver o resultado do detector, lendo as telas renderizadas a 1280 e 390 px, claro e escuro, contra `PRODUCT.md`, `DESIGN.md`, o glossário e a arquitetura de informação. Avaliação B, `impeccable detect`: regex sobre 38 arquivos (`componentes/auditoria`, as telas, `dominio`, `prototipo`, as rotas) sem achado, e por URL em oito rotas (histórico, relatório, painel do documento, Itens fora do catálogo, Nova Auditoria, exportação, DANFSe, Gratuito). `audit`: as cinco dimensões de `audit.md` lidas contra o código e as capturas, mais o axe em toda tela e estado.
- **Hallmark** (`sloplint.mjs --scope app` estático nas pastas de tela e de rota; `--render --scope app --url` em nove rotas: histórico, relatório, painel do documento, Itens fora do catálogo, Nova Auditoria, exportação em PDF, DANFSe, Gratuito, Auditoria em processamento).
- **Testes**: axe (WCAG 2.0, 2.1 e 2.2, A e AA) em toda tela e estado da onda 3, claro e escuro a 1280 px e a 390 px; "nada passa da borda no celular"; 22 casos de teclado; regressão visual em Docker (Linux); testes unitários do domínio.

**Limites:** quem construiu a tela é quem rodou o `detect`, o `sloplint` e o `audit`; a Avaliação A do `critique` foi de um subagente sem acesso ao restante da conversa, mas é do mesmo modelo e não é independente de pessoa. O `detect` por URL e o tier de render do Hallmark rodam só no esquema claro e em parte das rotas; o escuro é coberto pelo axe, pelo contraste dos tokens e pela regressão visual. Leitores de tela, toque real, Firefox, Safari, impressão e o PDF real não foram usados. Nenhuma das ferramentas substitui a aprovação do Douglas.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | Hallmark FAIL 34 (render) | Rolagem horizontal da página no celular (493 px de largura em 375): o texto só para leitor de tela do `SeloGravidade` é absoluto e, dentro da tabela rolável, escapava da região | `SeloGravidade` é `relative`: o texto fica contido |
| 2 | Teste "nada passa da borda" (celular) | `span.texto-codigo` do painel (Esperado, Encontrado, linha de "Classificações usadas") passava de 390 px | Quebra em qualquer ponto (`overflow-wrap: anywhere`) e a linha de "Classificações usadas" quebra em texto corrido |
| 3 | Impeccable `detect` (URL) | Linha de 88 a 91 caracteres na explicação do Pro e em Itens fora do catálogo; palavra sozinha na última linha de Nova Auditoria | `max-w-xl` nos parágrafos e `text-pretty` no cabeçalho |
| 4 | Hallmark WARN F1 | Aspas retas em texto corrido no painel | Aspas tipográficas |
| 5 | Hallmark REFLEX 49b | Link de documento, de Auditoria e de período quebrava em duas linhas a 320 px | `whitespace-nowrap` nos rótulos curtos |
| 6 | Hallmark WARN F17 | Base legal espremida em 104 px (quatro linhas) na prévia do PDF | Folha mais larga (`max-w-4xl`) e largura mínima nas colunas Base legal, Esperado e Encontrado |
| 7 | Crítica, P1 | "Não conferido" lia como limpo na lista: "Divergências 0" e "Maior gravidade: Nenhuma", espalhado entre os sem divergência | A célula diz "Sem conferência" (e `–` com texto para leitor de tela no contador) e a ordem padrão põe os não conferidos e os não processados logo depois das divergências, antes dos sem divergência |
| 8 | Crítica, P1 | Com o painel aberto não havia navegação entre documentos: três a quatro teclas por documento | Botões "Anterior" e "Próximo" com `k` e `j` (teclas à mostra e em `aria-keyshortcuts`), "Documento n de N da página" em `role=status`; a troca usa `replace`, o painel e o foco ficam. Teste de teclado novo |
| 9 | Crítica, P1 | Item com a Classificação igual dos dois lados aparecia "Divergente" quando só o valor divergia | Novo resultado de item "Valor diverge" (a Classificação confere); "Divergente" fica para a Classificação |
| 10 | Crítica, P1 | Prévia da exportação cortava a Base legal; a planilha escondia colunas sem aviso | Folha e colunas ajustadas (item 6) e a legenda da planilha diz que a tabela rola e quais colunas ficam fora da vista |
| 11 | Crítica, P1 | Celular: Situação e Maior gravidade ficavam fora da tela e o painel abria depois de cerca de 700 px de filtros | Colunas reordenadas (Documento, Situação, Maior gravidade, Divergências, depois Emissão, Versão e Valor; no painel, Resultado e Diferença antes dos códigos e dos valores) e, abaixo de 64 rem com o painel aberto, o resumo, o bloco e as abas somem (voltam ao fechar o painel) |
| 12 | Crítica, P2 | Os grupos de filtro somavam unidades diferentes sem dizer qual (documentos e divergências) | Cada grupo diz a unidade e o total: "Documentos por situação, 24 no relatório", "Divergências por gravidade, 11 no relatório" |
| 13 | Crítica, P2 | Filtros combinam em E e o vazio de filtro não dizia isso | O texto do vazio de filtro diz que os filtros se somam |
| 14 | Crítica, P2 | Aba Divergências: coluna de descrição espremida, Esperado e Encontrado largos e à direita, "Todo o documento" em mono | Descrição com largura mínima, Esperado e Encontrado em texto que quebra, "Todo o documento" em Atkinson |
| 15 | Crítica, P2 | Contradição no painel: Item com Classificação confirmada aparecia "Não comparado" ao lado de "Classificações usadas" | O aviso do documento diz a regra: o documento é conferido por inteiro, e enquanto um Item não tiver Classificação confirmada os outros também ficam sem comparação (decisão D-U3 abaixo) |
| 16 | Crítica, P2 | Histórico: a Auditoria em processamento parecia definitiva e a Evolução somava 38 contra 40 documentos sem explicar | A legenda da Evolução diz que não processados ficam de fora e que a Auditoria em processamento mostra só os documentos já conferidos |
| 17 | Crítica, P2 | Nova Auditoria: erro de arquivo só em cor e texto | Ícone de divergente nas linhas com problema |
| 18 | Crítica, P3 | Termos do glossário: "Conferência de NF-e e NFS-e" e "Conferência do arquivo" | "Auditoria de NF-e e NFS-e" e "Resultado do arquivo". "Conferir" como verbo e "verificado contra o XSD" seguem a pendência já registrada no `PRODUCT.md` |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 26a e REFLEX 26b (estático) | "Sem `:focus-visible`, `:active`, `:disabled`" em `auditoria.tsx` | Falso positivo por arquivo, como na #14 e na #15: o anel de 2 px está em `tokens.css` para todo elemento e os estados estão nos componentes base. O teste de teclado confere o anel |
| 2 | Hallmark REFLEX 49b | Link de base legal quebra em duas a quatro linhas a 320, 768 e 1024 px | É citação dentro de coluna estreita; `nowrap` empurraria a tabela para fora da região. Mesma recusa da #15 |
| 3 | Hallmark WARN F25 | Tabela abre com colunas fora da tela a 375 px | A coluna que nomeia a linha já fica fixa à esquerda (decisão da #15) e a tabela rola dentro da região focável; a reordenação (item 11) põe o que decide antes |
| 4 | Hallmark FAIL 73 (painel, 1440 px) | "Texto pintado sob outro elemento: `p.texto-legenda` sobre o XML" | Falso positivo: o `<pre>` fica dentro de uma região com `overflow-auto` e `max-h-72`; o detector mede as linhas escondidas pela rolagem. Conferido com `elementFromPoint` em todo `p.texto-legenda` do painel: nenhum está coberto |
| 4b | Impeccable `detect` `cramped-padding` | Região rolável do painel sem inset acima | A região é a tabela (`TabelaDensa`), cujo cabeçalho e cuja linha têm altura fixa de 36 px e texto centrado; mesmo padrão das telas da onda 1 |
| 5 | Hallmark carimbo (20) e Impeccable (reduced motion, craft floor) | Carimbo na primeira linha do CSS, movimento, cartão com sombra | O Conferai não é construção do Hallmark (C1) e o `DESIGN.md` fixa movimento, plano por padrão e nenhum cartão |
| 6 | Crítica, P2 | A gravidade reaproveita os ícones de estado (média igual a "a revisar", alta igual a "divergente") e deveria ter marca própria | Decisão de design: o sistema só tem quatro matizes de estado e a regra Never-Color-Alone pede forma e texto; o rótulo "Alta, Média, Baixa" e o peso visual decrescente carregam o nível. Uma marca de gravidade nova (barras, níveis) vira pergunta ao Douglas se o uso mostrar confusão. Registrado em C-U2 |
| 7 | Crítica, P2 | Filtros por faceta com contagem recalculada e chips incompatíveis desabilitados | As contagens vêm do relatório inteiro (a mesma regra de Itens, 6.3). O vazio de filtro explica a soma em E; recalcular por faceta é decisão de implementação com custo de consulta |
| 8 | Crítica, P2 | Cabeçalho do relatório empurra a lista para baixo e a linha "Base legal" é preenchimento | O bloco de rastreabilidade na primeira dobra é o princípio 1 e a linha de base legal diz onde ela está (por divergência). A lista começa abaixo da dobra a 800 px de altura: aceito para o relatório, que o contador lê de cima para baixo antes de filtrar |
| 9 | Crítica, P1 e P2 | Mobile: transformar as tabelas do painel em listas de rótulo e valor e reempilhar a linha da lista | Fora do que a onda 1 decidiu para tabelas no celular (primeira coluna fixa, rolagem na região). Os dois ajustes baratos (ordem das colunas e esconder o resumo com o painel aberto) entraram |
| 10 | Crítica, P2 | Seletor de arquivos nativo ("Choose Files", em inglês) e área de soltar | O seletor nativo é o `CampoArquivo` da #15 (teclado e leitor de tela de graça); o idioma é do navegador. Área de soltar fica para a implementação |
| 11 | Crítica, P2 | Comparar os Itens que dá e marcar o documento como "conferido em parte" | Decisão D-U3: um documento é conferido por inteiro, e a conta de "conferidos" nunca mistura meio conferido com conferido |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção. O Douglas pode reverter qualquer uma.

| # | Conflito | Decisão |
|---|---|---|
| D-U1 | A arquitetura de informação (6.10) trata a exportação como ação da tela e o DANFSe como ação do painel; não há tela para o resultado | U4 (prévia da exportação) e U5 (DANFSe) ganharam rota: o Douglas aprova o que vê, e PDF, planilha e DANFSe são as saídas que o contador entrega ao cliente (modo Read). Acrescentadas ao inventário e à tabela de parâmetros |
| D-U2 | Gravidade: o PRODUCT.md e a spec pedem "gravidade", e nenhum documento diz os níveis | Três níveis com critério dito (alta muda o tributo devido ou o XML foge do XSD; média é Classificação divergente sem efeito no valor; baixa é arredondamento de até R$ 0,01). Proposta de design, **decidido pelo orquestrador** (aceita como proposta; o motor confirma na implementação) |
| D-U3 | A 6.10 diz "documento não conferido neste ponto" quando um Item não tem Classificação confirmada, sem dizer se os outros Itens são comparados | O documento é conferido por inteiro ou não é: sem Classificação confirmada de algum Item (ou com Item fora do catálogo), o documento fica "não conferido" e nenhum Item dele é comparado. Evita um meio estado que se confunde com "conferido" e o contador resolve adicionando o Item ao catálogo e refazendo a Auditoria |
| D-U4 | XML bem formado que viola o XSD: divergência ou não conferido? A 6.10 lista "XML inválido" entre os não conferidos | XML **mal formado** (não dá para ler) é não conferido; XML **fora do XSD** é divergência de estrutura de gravidade alta (71), e a comparação de itens e valores daquele documento fica "não comparada" até ele passar no XSD |
| D-U5 | Adicionar Item fora do catálogo gasta Classificação do Plano? | Não: a sugestão já veio da Auditoria. Suposição, dita na tela; **decidido pelo orquestrador** (aceita como proposta); muda o limite de Classificações do Gratuito e do Pro, então a regra vale também no backend |
| D-U6 | `g` e `a` e a paleta | `g a` leva às Auditorias da Empresa ativa (4.3 já previa `a`) e a paleta ganha "Nova Auditoria" |
| D-U7 | Q15 e D8: aba para o Gratuito com marca Pro | A aba aparece com ícone, texto "Pro" e contorno; U1 e U2 trocam o conteúdo pela mesma explicação, com o preço dito e ação para C2. O estado é `?simular=gratuito`, como os demais estados de Plano |
| D-U8 | P2 da #15 ("as abas só existem quando a tela existe") | A aba Auditorias entra agora, com `recursoPro`, como previsto |
| D-U9 | A prévia de PDF e DANFSe seguem o tema da tela | O arquivo real é em papel claro; a prévia usa o papel do tema (não há como forçar o tema claro numa região só, os tokens são do `:root`) e diz isso |

## Pendências e o que não foi verificado

- **Critério de gravidade**, **limites de envio** (XML até 2 MB, ZIP até 50 MB e 500 documentos) e **Item adicionado gasta ou não Classificação** (D-U2, D-U5): **decidido pelo orquestrador** (PR #96, por delegação do Douglas), aceitos como propostos: gravidade alta/média/baixa com os critérios de D-U2, os limites de envio acima, e adicionar Item sugerido a partir da Auditoria não consome Classificação do Plano. O motor confirma o critério de gravidade na implementação.
- **Leiaute do DANFSe** e **nomes de elementos e caminhos do XSD**: ilustrativos; conferir contra o padrão nacional da NFS-e e o leiaute vigente na implementação.
- **E3 (Visão geral)** sem "Últimas Auditorias" (6.2): não tocada para não colidir com a onda 2.
- **Texto "em desenvolvimento"** da Auditoria em `/precos`, C2 e landing: sai quando a onda 3 for ao ar.
- **Fluxos simulados no navegador**: envio, worker, aviso ao concluir, PDF e exportação são `setTimeout` e estado local; nada persiste. O aviso de Auditoria concluída também está em N1 (`a_05`, já lido, para não mudar o contador da barra nas demais telas).
- **Não verificado**: estado carregando e erro do relatório em 390 px, escuro em 390 px, zoom de 200%, densidade confortável, leitores de tela, toque real, outros navegadores, PDF real.
- **Dados ilustrativos**: nenhum CNPJ, documento, chave de acesso, NCM, cClassTrib, norma, alíquota (9% de CBS, 18% de IBS e 17,7% nos valores divergentes) ou valor é real e nada foi conferido contra a Receita. Os números de exemplo ("24 documentos, 10 com divergência") valem para protótipo interno (C4, #13), nunca para página pública.
- Aprovado pelo orquestrador no PR #96 (por delegação do Douglas); falta o merge.
