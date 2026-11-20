# Revisão cruzada dos protótipos web da onda 4 (issue #19)

Cobre as telas web (`prototipos-onda4.md`): chaves de API, documentação e sandbox da API, lote de Classificação e Simulação do Simples Nacional. O app tem a sua própria revisão, no PR do app (`revisao-cruzada-prototipos-onda4-app.md`), porque a #19 saiu em dois PRs. As telas são do Impeccable; a revisão é dupla, no padrão da #15:

- **Impeccable** (`audit`, `critique`): `impeccable detect` sobre os arquivos novos (regex, 12 arquivos) e sobre cinco rotas renderizadas a 1280 e a 390 px, claro (Chaves de API, Referência da API, Sandbox, Lote em andamento, Simples Nacional); as cinco dimensões do `audit.md` lidas contra o código e as capturas; a crítica de desenho feita sobre as capturas de seis telas.
- **Hallmark** (`sloplint.mjs --scope app` estático nos arquivos e rotas novos; `--render --scope app --url` em sete rotas: Chaves de API, Documentação, Referência, Sandbox, Lote com falhas, Início do lote e Simples Nacional).
- axe (WCAG 2.0, 2.1 e 2.2, A e AA) em todo estado dos manifestos, claro e escuro, a 1280 px, e toda tela a 390 px; teclado; regressão visual.

**Limites:** quem construiu é quem revisou; não é uma revisão independente (mesmo limite das #12, #14 e #15). O render do Hallmark e o `detect` por URL rodam só no esquema claro; o escuro é coberto pelo axe, pelo contraste dos tokens e pela regressão visual. Leitores de tela, toque real, Firefox, Safari e impressão não foram usados. Nenhuma ferramenta substitui a aprovação do Douglas.

## Audit do Impeccable

| # | Dimensão | Nota | Achado principal |
|---|---|---|---|
| 1 | Acessibilidade | 3 | axe sem violação em 100 combinações de tela, estado, tema e largura; teclado cobre criar e revogar chave, sandbox, lote e Simples Nacional. Falta leitor de tela e o foco levado ao bloco "Chave criada" só foi conferido por teste, não ouvido |
| 2 | Desempenho | 3 | Telas estáticas com dados em memória; nada medido. Tabelas de até 14 linhas, sem virtualização (o lote real pode ter milhares de falhas: paginar na integração) |
| 3 | Tema | 4 | Nenhuma cor, fonte, raio ou medida solta (conferido por busca no código); os dois temas passam no axe e na regressão visual |
| 4 | Responsivo | 3 | Nada passa da borda da janela a 390 px; tabelas rolam na região focável com a primeira coluna fixa. Alvo de 36 px em controle, acima dos 24 px do WCAG 2.5.8, abaixo dos 44 px de toque (limite herdado da onda 1) |
| 5 | Integridade da implementação | 3 | Um defeito real e sistêmico achado (achado 1 abaixo); sem desvio do `DESIGN.md` além dos registrados |
| **Total** | | **16/20** | Bom |

## Crítica do Impeccable (`critique`)

- **O que funciona**: o estado fica dito em texto, não em cor. "Confirmados: 0" e "N sugeridas, das quais M a revisar" no lote; "Não coberto" e "Não calculado" no lugar do número do Simples Nacional; "estrutura inválida, valores não conferidos" no XML. A Versão das tabelas está na primeira dobra de todo resultado (caso do sandbox, verificação, lote, Simulação do Simples Nacional). A documentação em modo Read é só texto, tabela e código, sem chamada nem ilustração.
- **Prioridade 1**: a tela de chaves tem cinco blocos em sequência (criar, chaves, consumo, cabeçalhos). Criar vem primeiro porque é a tarefa de quem chega, mas depois da primeira chave o contador de ERP volta para ver o consumo e a lista. Hierarquia aceita para o protótipo; entrevistar um desenvolvedor antes de reordenar.
- **Prioridade 2**: o primário de "Lote" (Revisar os N a revisar) fica abaixo do resumo; num lote concluído a pessoa quer ir direto a ele. Mantido abaixo do resumo porque o resumo é o que diz o que aconteceu antes de pedir ação.
- **Persona, contador com carteira grande**: o início do lote avisa do limite antes de começar (restam 188) e o lote interrompido diz quantos Itens ficaram sem Classificação. Falta saber se o limite do lote é o do Pro (pendência 2 do `prototipos-onda4.md`).
- **Persona, desenvolvedor de ERP**: tem exemplo de pedido, resposta, erro e cabeçalhos. Falta o OpenAPI de verdade (vem dos contratos) e uma maneira de copiar o código; "Copiar" ficou fora do protótipo da documentação.

## Aceitos e corrigidos

| # | Origem | Achado | Correção |
|---|---|---|---|
| 1 | Hallmark FAIL 34 (Chaves de API e Sandbox) | Rolagem horizontal da página a 320, 375 e 414 px (scrollWidth 719 e 512): o texto só para leitor de tela (`sr-only`, posição absoluta) dentro da tabela que rola escapava do `overflow` e esticava a página. O teste de "nada passa da borda" não pegava porque o elemento tem 1 px | `RegiaoRolavel` ganhou `relative`, para toda tabela. Não apareceu na onda 1 porque nenhuma tabela dela tinha `sr-only` |
| 2 | Hallmark FAIL 73 (Lote com falhas) | Texto da tabela "pintado sob" o bloco de rastreabilidade a 1440 px | A tabela de falhas deixou de ter altura máxima com rolagem interna (14 linhas); o conteúdo cortado pela região era lido como coberto |
| 3 | Impeccable detect, `line-length` (Chaves de API, Referência, Simples Nacional) | Parágrafos e avisos com 86 a 183 caracteres por linha | `max-w-xl` nos parágrafos e avisos e descrição de cabeçalho curta; o `max-w-prose` (65ch) ainda dava mais de 80 caracteres por linha em Atkinson 16 px |
| 4 | Impeccable detect, `straggler` | Uma palavra sozinha na última linha ("valores.", "preenchimento.") | `text-pretty` nos parágrafos e legendas da documentação |
| 5 | Hallmark REFLEX 72 (Simples Nacional) | O texto longo do seletor de atividade quebrava dentro de um controle de 36 px | O campo ganhou largura (`max-w-xl`) |
| 6 | Teste de teclado | Nenhuma falha | O foco vai à confirmação de revogar e ao aviso de chave criada, conferido por teste |

## Recusados

| # | Origem | Achado | Por que recusado |
|---|---|---|---|
| 1 | Hallmark FAIL 26a e REFLEX 26b (estático) | "Sem `:focus-visible`, `:active`, `:disabled`" em `chaves-api.tsx` | Falso positivo por arquivo, como nas #14 e #15: o anel de 2 px está em `tokens.css` e `:active` e `:disabled` estão em `Botao` |
| 2 | Hallmark REFLEX 49b (Simples Nacional) | O link da base legal quebra em 2 e 3 linhas a 768 e 1024 px | Citação dentro de coluna estreita: `nowrap` empurraria a tabela para a rolagem horizontal, que é pior. Mesma recusa da #15 |
| 3 | Hallmark WARN F25 (Chaves de API, Simples Nacional) | Colunas fora da tela a 375 px | A coluna que nomeia a linha fica fixa e a tabela rola na região focável: decisão da #15 (achado 6) |
| 4 | Hallmark FAIL 20 (carimbo) | Carimbo do Hallmark | O Conferai não é construção do Hallmark (C1, #13) |
| 5 | Impeccable (reduced motion e craft floor) | Movimento a 0,01 ms e cartão com sombra | Fixados pelo `DESIGN.md` (Movimento, Shapes) |

## Conflitos e decisões

Nos conflitos com o `DESIGN.md` e a direção aprovada, prevalece a direção. O Douglas pode reverter qualquer uma.

| # | Conflito | Decisão |
|---|---|---|
| W1 | `DESIGN.md` manda código fiscal em mono tabular **à direita** em tabela; a documentação da API traz nomes de campo e caminhos em coluna | Nomes de campo, caminhos e métodos HTTP são identificadores, não números: mono, **à esquerda**, com o cabeçalho alinhado. Valores (CBS, IBS, IS, linhas) seguem à direita. A regra continua para código fiscal e valor |
| W2 | O Impeccable aconselha rota de documentação com busca, índice lateral fixo e "copiar" no código | Modo Read sem sidebar fixa: o índice "Nesta página" só fica ao lado a partir de 1024 px e rola com a página; sem busca (duas páginas) e sem "copiar" no protótipo |
| W3 | `PRODUCT.md` proíbe número de exemplo em página pública; a documentação da API é pública e precisa mostrar a forma da resposta | Valores de preenchimento (`T-0000`, `000000`, `0.00`) com a legenda "Exemplo da forma, com valores de preenchimento." em cada bloco, como a landing. Sandbox e chaves, atrás da Conta, usam números ilustrativos marcados |
| W4 | A arquitetura de informação trata o lote como L1 só de acompanhamento; o fluxo 13.3 deixa o início do lote para a importação | O protótipo traz o início como `lotes/novo` (L1n) e um link em I4: sem uma tela de início o limite do Plano não tinha onde aparecer antes de gastar |
| W5 | O `PRODUCT.md` diz "Auditoria" para a conferência de documentos; a spec diz "validação de XML" no sandbox (85) | A tela diz **Verificar XML**, no padrão do 12 da arquitetura de informação ("verificar", "estrutura (XSD)") |
| W6 | A história 93 pede que o Simples Nacional diga o que não cobre; o `DESIGN.md` não tem estado visual "não coberto" | Reuso da cor e do ícone de aviso ("a revisar") com o rótulo "Não coberto" e "Não calculado", o lugar fixo que o princípio visual 4 reserva |

## Pendências e o que não foi verificado

- As do `prototipos-onda4.md`: preço e limites do Plano de API, limite do lote, endereços e leiaute XML, entrada de P7 na navegação pública, PGDAS-D.
- **Dados ilustrativos**: nenhuma chave, CNAE, anexo, Classificação, valor ou lote é real; nada foi conferido contra a Receita ou a nota técnica.
- **Não usados**: leitores de tela, toque real, Firefox, Safari, impressão e PDF. A regressão visual roda só em Chromium, em Linux.
- A aprovação do Douglas continua pendente (critério de aceite da #19).
