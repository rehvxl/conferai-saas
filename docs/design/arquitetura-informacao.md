# Arquitetura de informação e fluxos

Issue #13, etapa "arquitetura de informação e fluxos" da trilha do ADR 0006. Produzido com o comando `shape` do Impeccable. **Sem visual**: nada aqui define cor, fonte, forma ou marca (isso é do `DESIGN.md` e da marca, issues #11 e #12). Termos do domínio seguem o `GLOSSARY.md`; o que não está lá está listado em [Termos fora do glossário](#12-termos-fora-do-glossário).

Convenções:

- **[suposição]** marca o que não vem da spec nem de pesquisa. Todas estão reunidas em [Suposições](#10-suposições).
- **Decisão (Dn)** é escolha feita neste documento para destravar o desenho; o Douglas pode revertê-la. Estão em [Decisões tomadas](#9-decisões-tomadas).
- **Decisão do Douglas (Qn)** é a resposta do Douglas a uma pergunta que a primeira versão deste documento deixou aberta, dada na aprovação do PR #67. Estão em [Decisões do Douglas](#11-decisões-do-douglas), com as pendências que continuam.
- Os números entre parênteses são as histórias de usuário da spec (issue #1). "Onda" é a da spec.
- As rotas usam português sem acento, no plural e em minúsculas, no padrão dos termos de domínio do `CODING_STANDARDS.md`.
- Wireframes de baixa fidelidade das telas centrais da onda 1: [`wireframes/index.html`](wireframes/index.html).

## 1. Brief (shape)

O comando `shape` prevê uma entrevista de descoberta. Esta execução é não interativa e o pedido já traz público, tarefas e restrições em `PRODUCT.md`; por isso não houve rodada de perguntas e as lacunas viraram [suposições](#10-suposições) e [perguntas](#11-decisões-do-douglas).

1. **Trabalho e público.** O contador de escritório pequeno, com dezenas a centenas de Empresas atendidas, em sessões longas no desktop, precisa classificar Itens, simular, consultar tabelas e justificar cada resultado ao cliente final ou ao fisco. Modo da superfície principal: **Operate** (painel). Públicas: **Persuade** (landing, preços, Simulador público). Ajuda, termos e documentação da API: **Read**. Exportações: **Read** (`PRODUCT.md`, "Superfícies e modos").
2. **Resultado e prova.** Sucesso: o contador confirma uma Classificação com a base legal e a Versão das tabelas **na mesma tela**, e depois explica o resultado a quem não é do ramo. A estrutura de informação existe para que nenhum resultado apareça sem fonte (princípio 1) e nenhuma Classificação sugerida se passe por confirmada (princípio 2).
3. **Tese estrutural.** (a) A **Empresa atendida é o contexto**: quase tudo o que o contador faz acontece dentro de uma, e trocar de Empresa é um gesto de teclado. (b) O **Item aberto ao lado da lista** (mestre-detalhe) é a unidade de trabalho: o painel do Item traz Classificação, base legal e Versão das tabelas juntas. (c) Um **bloco de rastreabilidade** (Versão das tabelas, base legal, estado, quem e quando) é o mesmo componente de informação em todo resultado e exportação. (d) Estado na URL em tudo que filtra, ordena ou identifica.
4. **Escopo e fronteiras.** Mapa de telas das ondas 1 a 4 (web e app), navegação, URLs, hierarquia das telas principais e seis fluxos. Fora: visual, copy final, componentes (próxima etapa da trilha), e-mails transacionais e o painel interno do dono, **exceto a administração mínima** (AD1 e AD2: Contas, Conta de teste e uso de IA), que entra nos protótipos da onda 1 (#15). O app é mapeado no nível de mapa e navegação, porque `PRODUCT.md` registra plataforma "web" e manda reavaliá-la quando o app entrar.
5. **Estados e faixas.** Carteira de 1 (Plano Gratuito) a cerca de 300 Empresas atendidas; centenas a milhares de Itens por Empresa; Auditoria de um a centenas de documentos. Estados de toda região com dados: carregando, vazio, erro, completo, e os de limite do Plano e de tabela desatualizada ([seção 7](#7-padrões-transversais)).
6. **Interação e layout (intenção, não CSS).** Barra superior global mais abas dentro da Empresa atendida; sem barra lateral (menos de sete destinos globais); mestre-detalhe para Itens, divergências e códigos; modal só como último recurso; teclado primeiro com opção de desligar atalhos de uma tecla.
7. **Restrições e decisões que o construtor não pode inventar.** WCAG 2.2 AA; tema claro e escuro; português do Brasil; Pro a R$ 99 por mês (Q2), mas limites do Pro, limites do Simulador público (#17) e preço do Plano de API ainda indefinidos; termos fora do glossário dependem de decisão; lista em [Decisões do Douglas e pendências](#11-decisões-do-douglas).

## 2. Princípios que a estrutura precisa cumprir

Vêm de `PRODUCT.md`; cada um vira uma regra de informação verificável nas telas.

| Princípio | Regra de informação |
|---|---|
| 1. Rastreabilidade sempre visível | O bloco de rastreabilidade aparece **na primeira dobra** de Item, Simulação, relatório de Auditoria, detalhe de código das tabelas e em cada página de PDF/planilha. Nunca atrás de abas ou "ver mais". |
| 2. Sugerida nunca se passa por confirmada | O estado é dito em texto (e não só por cor ou ícone) em toda lista e painel; a origem (regra ou IA) acompanha; "a revisar" é marca sobre sugerida. Confirmar é ato explícito e atua só no Item **aberto** (com base legal e Versão à vista), nunca em linha apenas selecionada. |
| 3. A responsabilidade é do profissional | O aviso (54) aparece onde há Classificação sugerida (painel do Item, Classificação avulsa, Simulação com Item sugerido), não em telas sem ela. |
| 4. O produto declara seus limites | Confiança baixa, Versão desatualizada, Simples Nacional parcial, Item sugerido na Simulação e documento sem Classificação confirmada na Auditoria aparecem como "não coberto" ou "não conferido", nunca como número limpo ou conformidade. |
| 5. Feito para volume e repetição | Trocar de Empresa atendida, confirmar e exportar são alcançáveis só com o teclado; a densidade não esconde base legal nem Versão. |

## 3. Mapa de telas

Prefixos: **P** públicas, **A** acesso, **E** Empresas atendidas, **I** Itens e Classificação, **S** Simulação, **T** tabelas, **N** avisos, **C** Conta, **R** transição da reforma, **U** Auditoria, **L** lote, **M** app. As telas marcadas "estado" ou "painel" compartilham a rota da tela-mãe, com estado na URL.

### 3.1 Visão geral

```mermaid
flowchart TD
  classDef futura stroke-dasharray: 5 3
  subgraph PUB["Públicas"]
    P1["P1 Landing"]
    P2["P2 Preços"]
    P3["P3 Termos"]
    P4["P4 Privacidade"]
    P5["P5 Ajuda"]
    P6["P6 Simulador público, onda 2"]:::futura
    P7["P7 Documentação da API, onda 4"]:::futura
    P8["P8 Sandbox, onda 4"]:::futura
  end
  subgraph ACE["Acesso"]
    A1["A1 Cadastro"]
    A2["A2 Termos após Google"]
    A3["A3 Confirmar e-mail"]
    A4["A4 Entrar"]
    A5["A5 Recuperar senha"]
    A6["A6 Redefinir senha"]
  end
  subgraph PAI["Painel"]
    EMP["Empresas atendidas, E1 a E4"]
    ITE["Itens e Classificação, I1 a I6"]
    SIM["Simulação, S1 a S5"]
    TAB["Tabelas e Versões, T1 a T7"]
    AUD["Auditoria, U1 a U3, onda 3"]:::futura
    TRA["Transição, R1 a R5, onda 2"]:::futura
    LOT["Lote, L1, onda 4"]:::futura
    AVI["N1 Central de avisos"]
    CON["Conta e Plano, C1 a C6"]
    ADM["Administração mínima, AD1 e AD2, só o dono"]
  end
  P1 --> A1
  P1 --> P2
  P2 --> A1
  P6 --> A1
  A1 --> A3
  A1 --> A2
  A3 --> A4
  A4 --> EMP
  EMP --> ITE
  EMP --> SIM
  EMP --> AUD
  EMP --> TRA
  ITE --> LOT
  ITE --> SIM
  TAB --> AVI
  AVI --> TAB
  EMP --> CON
```

### 3.2 Árvore do painel por Empresa atendida

```mermaid
flowchart LR
  classDef futura stroke-dasharray: 5 3
  E1["E1 Empresas atendidas"] --> E2["E2 Nova Empresa atendida"]
  E1 --> E3["E3 Visão geral"]
  E3 --> E4["E4 Dados"]
  E3 --> I1["I1 Itens, lista com painel"]
  I1 --> I2["I2 Item e Classificação"]
  I1 --> I3["I3 Novo Item"]
  I1 --> I4["I4 Importar planilha"]
  I4 --> I5["I5 Resultado da importação"]
  I4 --> L1["L1 Lote, onda 4"]:::futura
  E3 --> S1["S1 Simulações"]
  S1 --> S2["S2 Nova Simulação"]
  S1 --> S4["S4 Resultado da Simulação"]
  S4 --> S5["S5 Refazer e comparar"]
  S4 --> R1["R1 Visão Transição, onda 2"]:::futura
  E3 --> R2["R2 Transição, Cenários, onda 2"]:::futura
  R2 --> R3["R3 Cenário"]:::futura
  R2 --> R4["R4 Comparar Cenários"]:::futura
  R2 --> R5["R5 Projeção da Empresa"]:::futura
  E3 --> U1["U1 Auditorias, onda 3"]:::futura
  U1 --> U2["U2 Nova Auditoria"]:::futura
  U1 --> U3["U3 Relatório de Auditoria"]:::futura
```

### 3.3 Inventário com rotas e histórias

Cada tabela abaixo é lida por script para conferir a cobertura das 100 histórias (ver [seção 8](#8-rastreabilidade-histórias-e-telas)).

**Públicas (sem Conta)**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| P1 | Landing | `/` | 1 | Persuade | 12 |
| P2 | Preços | `/precos` | 1 | Persuade | 12, 13, 14 |
| P3 | Termos de uso | `/termos` | 1 | Read | 10 |
| P4 | Política de privacidade | `/privacidade` | 1 | Read | 10 |
| P5 | Ajuda (índice e artigos) | `/ajuda`, `/ajuda/:artigo` | 1 | Read | sem história própria |
| P6 | Simulador público limitado | `/simulador` | 2 | Persuade com ferramenta | 69 |
| P7 | Documentação da API | `/desenvolvedores`, `/desenvolvedores/referencia` | 4 | Read | 82, 83, 86, 87, 88 |
| P8 | Sandbox da API | `/desenvolvedores/sandbox` | 4 | Operate | 84, 85 |

**Acesso**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| A1 | Cadastro (e-mail e senha, Google; Apple na onda 4) | `/cadastro` | 1 | Operate | 1, 2, 10, 11, 12, 94 |
| A2 | Aceite dos termos após entrar com Google pela primeira vez | `/cadastro/termos` | 1 | Operate | 11 |
| A3 | Confirmar e-mail (aguardando, reenviar, verificado, link inválido) | `/confirmar-email` | 1 | Operate | 3 |
| A4 | Entrar | `/entrar` | 1 | Operate | 1, 2, 5, 6, 94 |
| A5 | Recuperar senha | `/recuperar-senha` | 1 | Operate | 4 |
| A6 | Redefinir senha | `/redefinir-senha?token=` | 1 | Operate | 4 |

**Empresas atendidas**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| E1 | Empresas atendidas (lista, busca, filtros, arquivadas) | `/empresas` | 1 | Operate | 13, 24, 28, 29, 30 |
| E2 | Nova Empresa atendida (CNPJ, preenchimento automático) | `/empresas/nova` | 1 | Operate | 13, 24, 25, 26 |
| E3 | Visão geral da Empresa atendida | `/empresas/:empresaId` | 1 | Operate | 30, 40 |
| E4 | Dados da Empresa atendida (editar, arquivar, desarquivar) | `/empresas/:empresaId/dados` | 1 | Operate | 25, 27, 29 |

**Itens e Classificação**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| I1 | Itens (lista com painel do Item; filtros por estado; classificar todos) | `/empresas/:empresaId/itens` | 1 | Operate | 19, 23, 31, 34, 35, 47, 52 |
| I2 | Item e Classificação (painel de I1 ou página inteira) | `/empresas/:empresaId/itens/:itemId` | 1 | Operate | 23, 34, 40, 43 a 51, 54, 59 |
| I3 | Novo Item | `/empresas/:empresaId/itens/novo` | 1 | Operate | 31, 34 |
| I4 | Importar planilha (arquivo, mapeamento de colunas) | `/empresas/:empresaId/itens/importar` | 1 | Operate | 32 |
| I5 | Resultado da importação (aceitas, rejeitadas, motivo) | `/empresas/:empresaId/itens/importar/:importacaoId` | 1 | Operate | 33, 52 |
| I6 | Classificação avulsa | `/classificacao` | 1 | Operate | 23, 43 a 47, 53, 54 |

**Simulação**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| S1 | Simulações da Empresa atendida | `/empresas/:empresaId/simulacoes` | 1 | Operate | 30, 60, 61, 62 |
| S2 | Nova Simulação (a partir do catálogo) | `/empresas/:empresaId/simulacoes/nova` | 1 | Operate | 56, 58, 59, 93 |
| S3 | Simulação avulsa (sem Empresa atendida) | `/simulacao` | 1 | Operate | 56 |
| S4 | Resultado da Simulação com memória de cálculo | `/empresas/:empresaId/simulacoes/:id` | 1 | Operate | 40, 56, 57, 59, 60, 62 |
| S5 | Refazer com a Versão atual e comparar com a original | `/empresas/:empresaId/simulacoes/:id/comparar` | 1 | Operate | 61 |

**Tabelas e Versões das tabelas**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| T1 | Consulta de tabelas (índice: NCM, NBS, CST, cClassTrib, alíquotas, fundamentação legal) | `/tabelas` | 1 | Operate | 36, 37, 40, 42 |
| T2 | Tabela (busca, filtros, Versão ou data) | `/tabelas/:tabela` | 1 | Operate | 36, 37 |
| T3 | Detalhe de um código, com base legal | `/tabelas/:tabela/:codigo` | 1 | Operate | 36, 37, 45 |
| T4 | Versões das tabelas (lista) | `/tabelas/versoes` | 1 | Operate | 37, 38, 40, 42 |
| T5 | Comparar duas Versões das tabelas | `/tabelas/versoes/comparar?de=&para=` | 1 | Operate | 38 |
| T6 | Impacto de uma Versão nos Itens confirmados | `/tabelas/versoes/:versaoId/impacto` | 1 | Operate | 39 |
| T7 | Simples Nacional: atividades e Classificação por data | `/tabelas/simples-nacional?em=` | 4 | Operate | 92, 93 |

**Avisos**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| N1 | Central de avisos | `/avisos` | 1 | Operate | 17, 19, 39, 79, 91, 97 |

**Conta e Plano**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| C1 | Conta (nome do escritório e CRC para os PDFs, provedores de login, sair de todos os dispositivos) | `/conta` | 1 | Operate | 5, 7, 68 |
| C2 | Plano e uso (limites, Assinatura, portal do assinante) | `/conta/plano` | 1 | Operate | 13, 14, 15, 16, 17, 18, 19, 20, 80, 89, 98, 99 |
| C3 | Dados e privacidade (exportar, aceite registrado) | `/conta/dados` | 1 | Operate | 8, 9, 10, 11 |
| C4 | Excluir Conta | `/conta/dados/excluir` | 1 | Operate | 8 |
| C5 | Preferências (densidade, tema, atalhos de teclado) | `/conta/preferencias` | 1 | Operate | sem história própria |
| C6 | Chaves de API e consumo | `/conta/chaves-api` | 4 | Operate | 81, 86, 89 |

**Transição da reforma (onda 2)**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| R1 | Visão Transição de uma Simulação, ano a ano de 2026 a 2033 | `/empresas/:empresaId/simulacoes/:id?visao=transicao` | 2 | Operate | 63, 64, 67, 68 |
| R2 | Transição da Empresa atendida (Cenários, Projeção) | `/empresas/:empresaId/transicao` | 2 | Operate | 65, 66 |
| R3 | Cenário (montar e editar) | `/empresas/:empresaId/transicao/cenarios/:id` | 2 | Operate | 65, 67 |
| R4 | Comparar Cenários lado a lado | `/empresas/:empresaId/transicao/comparar?ids=` | 2 | Operate | 65, 67, 68 |
| R5 | Projeção agregada da Empresa atendida | `/empresas/:empresaId/transicao/projecao` | 2 | Operate | 66, 67, 68 |

**Auditoria (onda 3)**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| U1 | Auditorias da Empresa atendida (histórico por período) | `/empresas/:empresaId/auditorias` | 3 | Operate | 76, 80 |
| U2 | Nova Auditoria (envio de XML ou ZIP) | `/empresas/:empresaId/auditorias/nova` | 3 | Operate | 70, 79, 80 |
| U3 | Relatório de Auditoria (resumo, divergências por documento e item; painel do documento) | `/empresas/:empresaId/auditorias/:id` | 3 | Operate | 40, 71, 72, 73, 74, 75, 77, 78, 79 |
| U4 | Prévia da exportação do relatório (PDF e planilha), aberta pelo menu Exportar de U3 (acrescentada na #18) | `/empresas/:empresaId/auditorias/:id/exportar` | 3 | Read | 77 |
| U5 | DANFSe de uma NFS-e do relatório (acrescentada na #18) | `/empresas/:empresaId/auditorias/:id/documentos/:docId/danfse` | 3 | Read | 78 |

**Lote (onda 4)**

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| L1 | Lote de Classificação (progresso e resumo de sugeridos e "a revisar") | `/empresas/:empresaId/itens/lotes/:loteId` | 4 | Operate | 90, 91 |

**App (onda 4)**. Nível de mapa; o detalhe do app fica na #19 (Q1).

| ID | Tela | Destino de navegação | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| M1 | Entrar (e-mail e senha, Google, Apple) | fora das abas | 4 | Operate | 94 |
| M2 | Empresas atendidas (lista e busca; troca de Empresa) | aba Empresas | 4 | Operate | 95 |
| M3 | Empresa atendida (resumo, Itens, Simulações) | aba Empresas | 4 | Operate | 95 |
| M4 | Itens da Empresa atendida (filtros por estado) | aba Empresas | 4 | Operate | 95 |
| M5 | Item e Classificação (ler, confirmar, corrigir) | aba Empresas | 4 | Operate | 48, 49, 95, 96 |
| M6 | Simulação (nova, resultado, motor embarcado, offline) | aba Simulação | 4 | Operate | 95, 100 |
| M7 | Tabelas (consulta) | aba Tabelas | 4 | Operate | 95 |
| M8 | Avisos (lista e destino das notificações) | aba Avisos | 4 | Operate | 97 |
| M9 | Conta e Plano (somente leitura, sem venda) | aba Conta | 4 | Operate | 98, 99 |

**Administração mínima do dono do produto** (Operate). Entra nos protótipos da onda 1 (#15), por decisão do Douglas; só o dono acessa, e para qualquer outra Conta a rota responde "não encontrado". Detalhe em [6.13](#613-ad1-e-ad2-administração-mínima).

| ID | Tela | Rota | Onda | Modo | Histórias |
|---|---|---|---|---|---|
| AD1 | Contas e Planos (lista de Contas, Plano, conceder e revogar Conta de teste) | `/admin/contas` | 1 | Operate | 20, 21 |
| AD2 | Uso e custo de IA (Contas por Plano, uso de IA por Conta, limite de gasto por Conta) | `/admin/uso` | 1 | Operate | 22, 23 |

**Reservado, sem desenho nesta trilha** (sincronização das tabelas; fora da administração mínima). Esta linha **não** conta como cobertura.

| ID | Tela reservada | Rota | Onda | Histórias que cobriria |
|---|---|---|---|---|
| AD3 | Sincronização das Versões das tabelas (estado e alertas) | `/admin/tabelas` | 1 | 41, 42 |

## 4. Navegação global

### 4.1 Web (painel)

Duas camadas, sem barra lateral. D1.

```mermaid
flowchart TB
  subgraph TOP["Barra superior (sempre)"]
    direction LR
    M["Marca → /empresas"]
    SEL["Seletor de Empresa atendida"]
    G["Empresas atendidas, Tabelas, Avulsas ▾"]
    UT["Busca e comandos Ctrl/⌘ K"]
    AV["Avisos"]
    US["Uso do Plano"]
    CT["Conta ▾"]
  end
  subgraph CTX["Cabeçalho da Empresa atendida (só em /empresas/:empresaId/...)"]
    direction LR
    H["Razão social e CNPJ, regime"]
    AB["Abas: Visão geral, Itens, Simulações, Transição, Auditorias, Dados"]
  end
  TOP --> CTX
```

**Camada 1, global** (barra superior):

| Elemento | Conteúdo | Observação |
|---|---|---|
| Marca | Leva a `/empresas` (logado) ou `/` (visitante) | |
| Seletor de Empresa atendida | Razão social abreviada e CNPJ da Empresa ativa; abre a paleta já no grupo "Empresas atendidas" | Ver 4.2 |
| Empresas atendidas | `/empresas` | |
| Tabelas | `/tabelas` (Consulta, Versões; Simples Nacional na onda 4) | |
| Avulsas | Menu: Classificação avulsa (`/classificacao`), Simulação avulsa (`/simulacao`) | Ficam fora da Empresa atendida por definição (53, 56) |
| Busca e comandos | Abre a paleta (Ctrl/⌘ K) | Também mostra o atalho |
| Avisos | `/avisos`, com contagem de não lidos | Ver 4.4 |
| Uso do Plano | Resumo curto do Plano e do consumo do mês (Classificações e Simulações usadas de 20, no Gratuito); leva a `/conta/plano` | Limites sempre à vista (`PRODUCT.md`, tarefa 7) |
| Conta | Menu: Conta, Plano e uso, Dados e privacidade, Preferências, Atalhos (`?`), Ajuda, Administração (só para o dono do produto), Sair | Chaves de API entra na onda 4 |

**Camada 2, contexto da Empresa atendida** (só sob `/empresas/:empresaId/...`): cabeçalho com razão social, CNPJ e regime (Simples Nacional aparece como tal, com o aviso de cobertura parcial na onda 4) e abas. Aba "Auditorias" aparece a partir da onda 3 e, no Gratuito, mostra a marca de recurso Pro e leva à explicação (80), em vez de sumir (D8). Aba "Transição" entra na onda 2.

Dentro das abas, o terceiro nível é local à tela (filtros, painel do Item), nunca uma nova barra de navegação.

**Abaixo de cerca de 60 rem de largura**: a barra superior vira um menu; abas viram um seletor; o mestre-detalhe de Itens vira lista, e o Item abre em página inteira (rota I2). Lote e Auditoria continuam pensados para desktop (`pesquisa-identidade.md` §3, inferência).

**Migalhas de pão** só dentro da Empresa atendida e em níveis fundos (Empresas atendidas, Empresa, Itens, Item), úteis para quem chega por link.

**Título da aba do navegador**: `Seção, Nome curto da Empresa, Conferai` (por exemplo "Itens, Empresa Exemplo 01, Conferai"). Com várias abas abertas, é o que distingue a Empresa atendida; também atende WCAG 2.4.2.

### 4.2 Troca rápida de Empresa atendida

Tarefa 2 de `PRODUCT.md`: poucos gestos, só teclado. D2, D3.

- **Empresa ativa = a do caminho da URL.** Fora de `/empresas/:empresaId/...` (tabelas, avisos, Conta, avulsas) o seletor mostra a última Empresa ativa, guardada na Conta, como retorno; não escopa nada.
- **Abrir:** clique no seletor ou `Ctrl/⌘ K` em qualquer tela.
- **Sem digitar:** lista as cinco Empresas atendidas **recentes**, a mais recente fora a ativa em primeiro. `Ctrl/⌘ K`, `Enter` alterna para a anterior.
- **Digitando:** busca por razão social, nome fantasia e CNPJ, com ou sem pontuação e com dígitos parciais. Resultado mostra razão social, CNPJ e regime. Arquivadas aparecem por último, marcadas como arquivadas.
- **Confirmar:** `Enter` abre a Empresa **na mesma seção** em que o contador estava (Itens continua em Itens; Auditorias em Auditorias); filtros e Item aberto não migram. `Shift+Enter` abre em nova aba (vários monitores e abas).
- **Sem resultado:** oferece "Cadastrar Empresa atendida com este CNPJ" quando o texto é um CNPJ válido (24), levando o CNPJ a E2 por estado da página, nunca pela URL, senão "nenhuma Empresa atendida encontrada".
- **Carteira vazia (primeiro uso):** a paleta só oferece cadastrar.
- Lista em `/empresas` (E1) é o caminho de navegação visual para carteiras pequenas e para quem não usa o teclado; a paleta não é o único meio.

A paleta tem três grupos, nesta ordem: **Empresas atendidas**, **Ir para** (telas) e **Ações** (Nova Empresa atendida, Novo Item, Importar planilha, Nova Simulação, Exportar). Busca global de códigos NCM/NBS pela paleta fica fora da onda 1 ([Q9](#11-decisões-do-douglas)).

### 4.3 Atalhos de teclado

Todos são **proposta a validar com entrevistas** (não há pesquisa brasileira sobre o uso de atalhos; `PRODUCT.md`, suposição 6). Regras: (1) toda função tem caminho por mouse e por teclado padrão (Tab, Enter, Esc, setas); (2) **atalhos de uma tecla** (letras, `/`, `?`) só valem com o foco fora de campo de texto e podem ser **desligados ou remapeados** em Preferências (C5), por exigência do WCAG 2.1.4; (3) nenhum atalho da lista colide com os do navegador ou do sistema; `Ctrl/⌘ K` é a exceção deliberada, de uso comum em ferramentas, e o conflito com a barra de busca ou de endereço de alguns navegadores no Windows e no Linux fica registrado como risco **a verificar no protótipo** (a página precisa interceptar o atalho; [Q8](#11-decisões-do-douglas)). Cada atalho deve ser exposto também por `aria-keyshortcuts` e pelo texto do controle.

| Escopo | Atalho | Ação |
|---|---|---|
| Global | `Ctrl/⌘ K` | Abre a paleta (Empresas atendidas, Ir para, Ações) |
| Global | `?` | Lista de atalhos da tela |
| Global | `/` | Foca a busca ou o filtro da tela |
| Global | `g` e depois `e`, `i`, `s`, `a`, `t`, `v`, `n`, `c` | Ir para Empresas atendidas, Itens, Simulações, Auditorias, Tabelas, Versões das tabelas, Avisos, Conta e Plano. `i`, `s`, `a` valem para a Empresa ativa |
| Global | `Esc` | Fecha paleta, menu, diálogo ou painel do Item |
| Listas e tabelas | `j` ou `↓`, `k` ou `↑` | Próxima e anterior linha |
| Listas e tabelas | `Enter` | Abre a linha no painel (ou na página, fora do mestre-detalhe) |
| Listas e tabelas | `x` | Marca ou desmarca a linha para ação em lote |
| Listas e tabelas | `Ctrl/⌘ A` | Marca todas as linhas visíveis |
| Itens (I1) | `n` | Novo Item |
| Itens (I1) | `i` | Importar planilha |
| Painel do Item (I2) | `c` | **Confirma** a Classificação sugerida do Item aberto. Só age com o painel aberto (base legal e Versão à vista); nunca sobre linha apenas selecionada |
| Painel do Item (I2) | `e` | Corrigir a Classificação antes de confirmar |
| Painel do Item (I2) | `r` | Reabrir uma Classificação confirmada |
| Painel do Item (I2) | `p` | Pedir a Classificação (Item sem Classificação ou reaberto) |
| Itens e lotes | `Shift+C` | Classificar todos os Itens sem Classificação (52) |
| Telas com resultado | `Shift+E` | Abre o menu de exportação (PDF, planilha) |
| Simulação (S2, S3) | `Ctrl/⌘ Enter` | Simular |

`Enter` em uma linha **abre**; não confirma. A pesquisa (`pesquisa-identidade.md` §3) sugeria "Enter para confirmar"; este documento separa abrir de confirmar para proteger o princípio 2 ([Q7](#11-decisões-do-douglas)).

### 4.4 Avisos

Canal e lugar. D6.

- **Central de avisos (N1)**, na web, é o registro persistente. **Banners contextuais** aparecem onde o aviso age: limite próximo no ponto de uso (19), pagamento pendente em todo o painel (17), Versão nova afetando Itens na lista da Empresa afetada (39), tarefa concluída na tela da tarefa (79, 91).
- Eventos: limite do Plano próximo ou atingido, pagamento falhou, Assinatura cancelada, nova Versão das tabelas afeta Itens confirmados, Auditoria concluída, lote concluído, sincronização das tabelas atrasada (só para o dono, fora do desenho).
- E-mail transacional e push (app, onda 4) são canais **adicionais** e estão fora do desenho desta trilha; cada notificação push (97) tem uma tela de destino na central (M8 e N1).

## 5. URLs e estado na URL

Objetivo: abrir em nova aba, compartilhar o link e voltar de onde parou sem perder o contexto (`pesquisa-identidade.md` §3).

### 5.1 Regras

1. **Identidade no caminho; visão na query.** Caminho: Empresa atendida, Item, Simulação, Auditoria, tabela, código, Versão. Query: filtro, busca, ordenação, página, painel aberto, Versão consultada, visão.
2. **Empresa atendida por id opaco** no caminho (`:empresaId`), **nunca o CNPJ**, nem no caminho, nem na query, nem no título da aba (Q4, D3). URLs vão para histórico do navegador, logs e `Referer`. O CNPJ digitado em E2 ou na paleta viaja só no corpo da requisição e no estado da página, jamais como parâmetro de URL; o título da aba usa o nome curto da Empresa.
3. **Defaults ficam fora da URL.** Parâmetro inválido é ignorado, com aviso discreto na tela, nunca erro de página.
4. **Histórico do navegador.** Abrir um Item no painel **empilha** uma entrada (Voltar fecha o painel). Mudar filtro, busca ou ordenação **substitui** a entrada (Voltar sai da tela, não percorre cada tecla).
5. **Fora da URL** (efêmero ou preferência): linhas marcadas (`x`), rascunho de formulário, posição de rolagem, densidade e tema (Preferências, C5).
6. **Link é privado da Conta.** Quem abre o link de outra Conta, ou sem sessão, vai a `/entrar?proximo=<rota>` e, se a rota não for da sua Conta, vê "não encontrado" (sem confirmar que existe). Depois do login, volta à rota pedida.
7. Datas em ISO (`2026-10-01`); listas separadas por vírgula; nomes de parâmetro em português sem acento.

### 5.2 Parâmetros por tela

| Tela | Parâmetros | Observação |
|---|---|---|
| E1 `/empresas` | `q`, `situacao=ativas\|arquivadas`, `regime`, `ordem`, `pagina` | Padrão: ativas, ordem por razão social |
| I1 `/empresas/:empresaId/itens` | `q`, `estado=sem-classificacao,sugerida,a-revisar,confirmada`, `afetadosPor=:versaoId`, `ordem`, `pagina`, `item=:itemId` | `a-revisar` é subconjunto de `sugerida`; filtros combinam por "ou" (D5). `item` abre o painel |
| I5 | (caminho) `importacaoId`; `situacao=aceitas\|rejeitadas` | O resultado persiste com URL própria |
| S1 | `q`, `ordem`, `pagina`, `desatualizadas=1` | Simulações geradas por Versão anterior à vigente |
| S2, S3 | `item=:id,:id` (pré-seleciona Itens), `data`, `uf` | Rascunho fica fora da URL, só a pré-seleção entra |
| S4 | `visao=resultado\|memoria\|transicao` | `transicao` é a R1 (onda 2) |
| S5 | (caminho) | Compara com a Versão vigente no momento da abertura |
| T2 | `q`, `versao=:versaoId`, `em=AAAA-MM-DD`, `filtro...`, `pagina` | `em` resolve para a Versão vigente na data e é substituído por `versao` na URL (D4); a Versão consultada fica sempre visível |
| T3 | `versao` | |
| T5 | `de`, `para` | Padrão: a anterior e a vigente |
| T6 | (caminho) `versaoId`; `empresa=:empresaId` (id opaco) | |
| N1 | `tipo`, `lidos=0\|1` | |
| U1 | `periodo=AAAA-MM`, `situacao`, `pagina` | `periodo` traz as Auditorias cujos documentos tocam o mês; `situacao` é `em-processamento`, `concluida` ou `concluida-com-erros` |
| U2 | `refazer=:auditoriaId` | Refazer uma Auditoria com os mesmos documentos (#18) |
| U3 | `gravidade`, `documento=:docId`, `tipo=estrutura\|classificacao\|valores`, `situacao=divergente\|conforme\|nao-conferido\|falhou`, `visao=divergencias\|itens`, `ordem`, `pagina` | `documento` abre o painel do documento; `visao` troca a lista de documentos (padrão) pela de divergências por item ou pela de Itens fora do catálogo; `situacao` e `ordem` acrescentados na #18 |
| U4 | `formato=pdf\|planilha` | |
| R4 | `ids=:a,:b` | |
| L1 | (caminho) `loteId` | |
| AD1 | `q`, `plano=gratuito,pro`, `origem=assinatura,teste`, `pagina` | Só o dono |
| AD2 | `periodo=AAAA-MM`, `plano`, `ordem`, `pagina` | Só o dono |
| A4, A1 | `proximo=<rota interna>` | Só rotas internas; ver regra 6 |
| A6 | `token` | Uso único, vida curta (decisão de Contas) |

## 6. Hierarquia das telas principais

Cada tela abaixo traz a **ordem de leitura** (o que o olho precisa achar primeiro), as ações, o estado na URL e os estados. A ordem é de informação, não de posição visual: o `DESIGN.md` e os protótipos decidem a forma. "Região" é uma área que carrega dados e por isso tem os quatro estados de [7.2](#72-estados-de-uma-região-com-dados).

### 6.1 E1, Empresas atendidas

Objetivo: achar rápido um cliente e ver onde há trabalho pendente (28, 30).

1. Busca (foco automático com `/`) e filtros (situação, regime).
2. Tabela: razão social, CNPJ, regime e **uma coluna de pendência** com contagens de Itens por estado (sem Classificação, sugeridos, a revisar) e de Itens afetados por nova Versão. Sem gráficos.
3. Ação primária: Cadastrar Empresa atendida (`Ctrl/⌘ K` também). Quando o limite do Plano está atingido, a ação fica indisponível com o motivo e o caminho para o Plano (13, 19).
4. Arquivadas: filtro, não aba; linhas arquivadas são só leitura até desarquivar (29). **Arquivadas continuam contando no limite de Empresas atendidas do Gratuito** (Q12); a ação Arquivar diz isso antes de confirmar.

Estados: vazio (primeiro uso: uma ação, "Cadastrar Empresa atendida"; explica o que cada CNPJ guarda: Itens, Classificações, Simulações e Auditorias); vazio de filtro (limpar filtros); carregando; erro com repetir.

### 6.2 E3, Visão geral da Empresa atendida

Objetivo: retomar de onde parou (tarefa 2).

1. Cabeçalho da Empresa (nome, CNPJ, regime) com as abas.
2. **O que pede atenção agora**, em ordem de urgência: Itens afetados por nova Versão (leva a I1 com `afetadosPor`); Itens "a revisar"; Itens sem Classificação; Simulações geradas por Versão anterior; Auditoria concluída com divergências (onda 3).
3. Resumo do catálogo por estado (contagens) com atalho para I1 filtrada.
4. Últimas Simulações e últimas Auditorias (cinco de cada), com a Versão das tabelas de cada uma.
5. Dados cadastrais resumidos e acesso a E4.

Estados: Empresa sem Itens (a ação é Importar planilha ou Novo Item, nessa ordem de destaque quando a carteira é grande [suposição]); regiões independentes, cada uma com carregando e erro próprios.

### 6.3 I1, Itens (lista com painel)

Objetivo: classificar, revisar e confirmar em volume (tarefa 1, a mais frequente [suposição]).

Layout de informação: **barra de contexto**, **lista** e **painel do Item** (I2) lado a lado em desktop.

1. Barra de contexto: Empresa ativa, **contagem por estado** clicável como filtro ("sem Classificação, sugeridas das quais N a revisar, confirmadas"), busca e filtro de estado, uso do Plano (Classificações do mês).
2. Lista: descrição, NCM ou NBS, estado da Classificação em **texto**, origem (regra ou IA) quando sugerida, CST e cClassTrib, Versão das tabelas da Classificação. Códigos e números alinhados à direita em fonte tabular. Densidade de 32 a 36 px por linha por padrão, com opção confortável (C5).
3. Barra de ações (muda com a seleção): Novo Item, Importar planilha, Classificar todos os sem Classificação (52), Exportar (planilha com as colunas da tela), Excluir (com desfazer).
4. Painel do Item aberto (`?item=`): ver 6.4.
5. Faixa de aviso quando há tarefa em segundo plano (classificar todos) com progresso e a opção de sair da tela.

Estados da região da lista: carregando (esqueleto da tabela); vazio sem Itens (importar ou novo Item); vazio de filtro; erro; **limite atingido** (criar e classificar bloqueados, ler e editar não: 18); **limite de gasto de IA da Conta atingido** (23) bloqueia pedidos que dependem da IA e mantém os resolvidos por regra [suposição].

### 6.4 I2, Item e Classificação (painel ou página)

O painel e a página inteira são a mesma informação na mesma ordem. É a tela que mais carrega os princípios 1 a 3, por isso a ordem é rígida:

1. **Identificação do Item:** descrição, NCM ou NBS informado, unidade; ações de editar e excluir do Item (34).
2. **Estado da Classificação** em texto: sem Classificação, sugerida (origem: regra ou IA), sugerida e "a revisar" (com o motivo: validação falhou ou confiança baixa), confirmada (por quem e quando).
3. **Classificação proposta ou confirmada:** NCM ou NBS, CST, cClassTrib.
4. **Bloco de rastreabilidade, junto do item 3 e na primeira dobra do painel:** base legal (trecho citado da LC 214/2025, do regulamento ou da tabela, com link ao código em T3) e **Versão das tabelas** que gerou o resultado. Nunca atrás de abas ou de "ver mais" (princípio 1).
5. **Justificativa e grau de confiança** (46); resultado da checagem do cClassTrib contra a Versão (47).
6. **Ação de decisão**, ao lado do aviso de responsabilidade (54), que só existe quando o estado é sugerida: Confirmar (`c`), Corrigir (`e`). Confirmada: Reabrir (`r`). Sem Classificação: Pedir Classificação (`p`).
7. **Aviso de Versão:** se uma Versão posterior afeta este Item, mostra o que mudou e as ações **Reabrir** (50) ou **Manter confirmada, revisada na Versão X**, que registra a revisão no histórico e mantém a Classificação confirmada (Q5; fluxo 13.6).
8. **Histórico** (51): linha resumida com a contagem de eventos e a lista expansível, cada evento com data, Conta, ação e Versão das tabelas, inclusive as revisões registradas.
9. **Simular este Item:** leva a S2 com o Item pré-selecionado (58).

A Classificação por **regra** (44) tem a origem "regra da tabela" e dispensa justificativa de IA e confiança; a base legal permanece. Em I6 (avulsa) vale a mesma ordem, sem identificação de Item e com "Salvar como Item" em vez de Confirmar. A consulta avulsa consome o limite mensal de Classificações (Q13) e a tela mostra o consumo.

Estados: carregando a sugestão (espera da IA, com cancelamento); erro de IA ou limite de IA (mantém o Item sem Classificação, oferece repetir ou classificar mais tarde); sugestão inválida (vai para "a revisar" com a causa).

### 6.5 I4 e I5, Importação

Fluxo em 13.3. Ordem de leitura de I4: (1) arquivo e formato aceito (CSV, XLSX); (2) mapeamento de colunas com **prévia das primeiras linhas** e coluna obrigatória destacada (descrição); (3) ação "Importar" com a contagem de linhas. I5: (1) resumo: linhas lidas, aceitas, rejeitadas; (2) tabela de rejeitadas com número da linha, motivo e conteúdo original, exportável para corrigir a planilha (33); (3) ação "Classificar os Itens sem Classificação" (52).

### 6.6 S2 e S3, Nova Simulação

1. Operação: Empresa atendida (fixa em S2; ausente em S3), data da operação, UF e município de destino.
2. Itens: escolhidos do catálogo (S2, 58) ou digitados à mão (S3), com valor, quantidade e a Classificação usada; **cada Item mostra o estado da Classificação**; o aviso (59) aparece quando há Item apenas sugerido, no formulário e outra vez no resultado.
3. Versão das tabelas que será usada (a vigente, dita antes de simular).
4. Ação: Simular (`Ctrl/⌘ Enter`).

Regime Simples Nacional (onda 4): faixa fixa que diz o que a Simulação ainda não cobre (93). Estados: validação por campo; Item sem Classificação (pede Classificação ou código à mão); limite de Simulações do mês. A Simulação avulsa (S3) consome esse limite (Q13) e a tela mostra o consumo.

### 6.7 S4, Resultado da Simulação

1. **Resultado:** CBS, IBS e Imposto Seletivo por Item e totais, com algarismos tabulares alinhados à direita.
2. **Bloco de rastreabilidade na primeira dobra:** Versão das tabelas, data da operação, estado das Classificações usadas e base legal por Item.
3. **Aviso de dependência** quando há Classificação apenas sugerida (59) e quando a Versão usada já não é a vigente (indicador de desatualizada com a ação "Refazer com a Versão atual", que leva a S5).
4. **Memória de cálculo** passo a passo (base, alíquotas, reduções, fórmula), aberta por padrão em um painel próprio ou aba `visao=memoria`, para quem precisa explicar ao cliente (57).
5. Ações: Salvar na Empresa atendida (60; já salva em S2 e vinda de S1), Exportar PDF e planilha (62, com a base legal e a Versão em cada página), Refazer (61).
6. Onda 2: aba "Transição" (R1).

Estados: calculando; erro do motor (mensagem e dados enviados); Simulação avulsa (S3) sem salvar, com a ação "Salvar na Empresa atendida" que pede a escolha da Empresa.

### 6.8 T2, T3, T5 e T6, tabelas e Versões

- **T2:** (1) **Versão das tabelas consultada**, com troca por Versão ou data (37) — sempre visível; (2) busca e filtros; (3) tabela de códigos com descrição; quem entra com data resolve para a Versão correspondente e a URL passa a ter `versao`. Estados: sem resultado; Versão fora do intervalo existente (diz o intervalo).
- **T3:** código, descrição, **base legal com o trecho citado**, regras associadas (por exemplo reduções e alíquotas, quando houver), Versão consultada, e a lista de Versões em que o código muda (cada uma com o antes e o depois e o link para T5). Com `?em=` (ou o campo "Consultar como era em"), mostra o código como era na data: a Versão vigente nela, a vigência que a cobre e a frase de que ele vigorava, ainda não vigorava ou já não vigorava.
- **T4:** lista de Versões (identificador, data, resumo das mudanças em contagens), com "Comparar" e "Ver impacto". A vigente é dita.
- **T5:** duas Versões escolhidas no topo; resultado agrupado por tabela (acrescentados, removidos, alterados) com o antes e depois de cada código alterado e link a T3 (38). Estado vazio: "sem diferenças".
- **T6:** (1) Versão e o resumo do que mudou; (2) **Itens confirmados afetados, agrupados por Empresa atendida**, com contagem; (3) por Empresa, a ação "Revisar" leva a I1 com `afetadosPor`. Estado vazio: nenhum Item confirmado afetado.

### 6.9 C2, Plano e uso

1. **Plano atual** e estado da Assinatura em texto: Gratuito; Pro ativo com próxima cobrança; Pro cancelado, vigente até uma data; pagamento pendente com o prazo; Conta de teste (Plano concedido manualmente, com a data de fim quando houver; sem portal do assinante); processando (acabou de voltar do checkout).
2. **Uso do mês:** Empresas atendidas (1 no Gratuito), Classificações (20) e Simulações (20), cada uma "usadas de limite", com a data de renovação. Itens acima dos limites ficam visíveis (18).
3. Ação conforme o estado: Assinar o Pro (14); Gerenciar Assinatura (portal do assinante: cartão, faturas, cancelar; 15); Atualizar cartão (pagamento pendente); Renovar (cancelada).
4. O que o Plano libera (comparação curta Gratuito e Pro; Auditoria é do Pro: 80). **Pro a R$ 99 por mês**, cobrado no cartão, **sem plano anual e sem teste automático** do Pro no MVP (Q2); os limites do Pro ainda não estão definidos e aparecem como "a definir". Auditoria no Gratuito: a aba aparece com a marca Pro e a explicação (Q15).
5. Plano de API (89) aparece apenas na onda 4, sem preço até decidido.

### 6.10 U3, Relatório de Auditoria (onda 3)

1. **Cabeçalho do resultado:** Empresa atendida, período, número de documentos, **Versão das tabelas de cada documento: a vigente na data do documento** (Q6), com a lista das Versões distintas no resumo, porque um relatório pode abranger mais de uma; situação (em processamento, concluída, concluída com erros).
2. **Resumo de divergências** por gravidade e por tipo (estrutura, Classificação, valores), como contagens filtráveis; documentos sem problema e documentos **não conferidos** (sem Classificação confirmada do Item, XML inválido) em contagem própria, nunca somados a "conformes" (princípio 4). Documento com data anterior à primeira Versão guardada também é "não conferido", com o motivo [suposição].
3. **Lista de documentos e itens** com divergências, ordenável por gravidade, com a base legal da regra violada.
4. **Painel do documento** (`?documento=`): XML recebido, resultado da estrutura (XSD), comparação item a item com a Classificação confirmada (esperado e encontrado), comparação dos valores de CBS, IBS e IS com a Simulação esperada (esperado e encontrado), base legal e Versão. Ações: **adicionar Item ao catálogo** com Classificação sugerida (75), **gerar DANFSe** em PDF para NFS-e (78).
5. Ações da tela: Exportar PDF e planilha (77).

Estados: carregando, vazio de filtro, erro e **vazio** de U1 (nenhuma Auditoria ainda; a ação é Nova Auditoria). Em processamento (79): a tela abre em estado de **tarefa em segundo plano** (progresso por documento, parciais já navegáveis, aviso ao concluir). Gratuito: a tela de U1 e U2 explica o recurso e leva a C2 (80).

### 6.11 Transição da reforma (onda 2, nível de hierarquia)

- **R1:** (1) série ano a ano de 2026 a 2033 de CBS e IBS da operação, em tabela e em gráfico, com a **tabela vir primeiro** (os gráficos são para apresentação, 67); (2) comparação com a carga atual dos tributos que serão extintos (64); (3) Versão das tabelas e premissas; (4) Exportar PDF com o nome do escritório e o CRC (68; dados em C1; o logo entra depois da marca, Q14).
- **R2:** lista de Cenários e a Projeção agregada da Empresa; **R3:** montar o Cenário (mix de Itens, volumes, UF de destino); **R4:** dois ou mais Cenários lado a lado com a mesma ordem de linhas; **R5:** projeção a partir do catálogo e volumes informados (66), com aviso de **quais Itens entram sem Classificação confirmada**.
- Estados das telas R1 a R5: carregando, erro do motor, Cenário sem Itens (a ação é adicionar Itens do catálogo), Empresa sem catálogo e Itens sem Classificação confirmada listados como "entram como sugerida". Cada região segue 7.2.
- **P6 (Simulador público):** ferramenta em primeiro plano e convite ao cadastro; limites decididos na #17 (Q3), em `prototipos-onda2.md`. R1 a R5 e os relatórios foram prototipados: a carga atual é informada pelo contador, e a tabela vem antes do gráfico.

### 6.12 Onda 4 em uma linha por tela

Estados de todas: carregando, vazio, erro, e o de tarefa em segundo plano (7.3) para L1.

- **L1:** progresso do lote, resumo de sugeridos e "a revisar", link a I1 filtrada (91). **T7:** pesquisa por data de atividades e Classificação para Simples Nacional, com o aviso de cobertura parcial. **C6:** lista de chaves (nome, criada em, último uso, revogar) e consumo por Plano com cabeçalhos. **P7 e P8:** documentação em modo Read e sandbox com casos de referência e validação de XML; toda resposta de exemplo mostra a Versão das tabelas e como fixá-la (87, 88).

### 6.13 AD1 e AD2, administração mínima

Só para o dono do produto (Operate, onda 1, protótipo na #15). Para qualquer outra Conta a rota responde "não encontrado". Todo acesso do dono a dados de uma Conta fica registrado [suposição]. O dono vê e-mail, Plano e uso de IA, não Empresas atendidas nem resultados do contador (suposição 12).

**AD1, Contas e Planos** (20, 21)

1. Busca por e-mail e filtros por Plano e por origem do Plano (Assinatura ou Conta de teste); lista com e-mail, Plano, origem e data de criação.
2. Detalhe da Conta, com o estado atual em texto: Plano e origem. A Assinatura paga **não** é editada aqui (vem do Stripe).
3. Ações: **Conceder Plano** como Conta de teste (Plano, motivo obrigatório, data de fim opcional) e **Revogar Conta de teste** (volta ao Gratuito; confirmação inline com o motivo registrado).
4. Histórico de concessões e revogações (quem, quando, motivo).

**AD2, Uso e custo de IA** (22, 23)

1. Contas por Plano, em contagens.
2. Tabela de Contas com uso de IA no mês e o custo acumulado, ordenável; Contas que atingiram o limite ficam marcadas em texto.
3. Limite de gasto de IA: o padrão e a exceção por Conta; o efeito no contador está em I1 e I2 (23).

Estados de ambas: carregando, vazio de busca, erro. AD3 (sincronização das tabelas, 41 e 42) continua reservada.

## 7. Padrões transversais

### 7.1 Bloco de rastreabilidade

O mesmo conteúdo de informação em tela, PDF e planilha: **Versão das tabelas** (identificador e data), **base legal** (norma, artigo ou anexo e o trecho), **estado** (sugerida, confirmada, a revisar) e, quando confirmada, **quem e quando**. Aparece em I2, S4, U3, T3 e em toda exportação (cabeçalho ou rodapé de cada página de PDF e uma aba ou colunas na planilha). A forma é do `DESIGN.md`; a regra de informação é: sem o bloco, o resultado é um defeito.

### 7.2 Estados de uma região com dados

| Estado | Regra |
|---|---|
| Carregando | Esqueleto do que vai chegar; operação longa mostra o que está fazendo. |
| Vazio | Diz o que pertence ali e oferece **uma** ação que o preenche. Vazio de filtro é outro estado e oferece "limpar filtros". |
| Erro | Diz o que quebrou e o que fazer, com repetir; dados já carregados permanecem. |
| Completo | Estado normal. |
| Parcial ou desatualizado | Quando o dado existe mas tem limite (Versão antiga, Item sugerido, cobertura parcial), o limite é dito junto ao dado (princípio 4). |

### 7.3 Tarefa em segundo plano

Usada em classificar todos (52), Auditoria em massa (79), lote (90) e importações grandes. Estrutura: **iniciar** (diz o que vai acontecer e a Versão das tabelas usada), **progresso** na própria tela com contagem, possibilidade de **sair** da tela, **aviso ao concluir** (N1, e push no app), **resultado persistente** com URL (importação, lote, Auditoria) e **repetir só o que falhou**. Cancelar quando o custo ou o efeito permitir. "Classificar todos" (52) da onda 1 é **um job no worker**, como o lote da onda 4 (Q10), e segue este padrão; o consumo do limite conta por Classificação concluída [suposição].

### 7.4 Limites do Plano

Aviso ao se aproximar (19; o ponto de corte é suposição [suposição]) e ao atingir. O bloqueio acontece **no ponto de uso** (cadastrar Empresa atendida, pedir Classificação, simular), diz o limite, o consumo e leva a C2. **Ler, editar e exportar dados existentes continuam** (18). O uso do Plano está na barra superior (4.1). **Empresas atendidas arquivadas contam no limite do Gratuito** (Q12). **Consultas avulsas (I6, S3) consomem o limite mensal** (Q13), e as telas avulsas mostram o consumo.

### 7.5 Ações destrutivas e reversíveis

| Ação | Tratamento |
|---|---|
| Excluir Item (34) | Desfazer por alguns segundos, sem diálogo. |
| Arquivar Empresa atendida (29) | Reversível em "arquivadas"; sem diálogo. |
| Reabrir Classificação (50) | Reversível por histórico (nada é sobrescrito). |
| Revogar chave de API (81) | Confirmação inline com o nome da chave. |
| Excluir Conta (8) | Tela própria (C4) que lista o que será apagado, explica que a Assinatura ativa é cancelada no Stripe antes do apagamento e exige digitar a frase de confirmação e a senha (ou reautenticar, para quem entra só com o Google). |

### 7.6 Exportação

Menu "Exportar" na barra de ações da tela (`Shift+E`): PDF e planilha. A planilha leva as **mesmas colunas da tela**, na ordem da tela, mais o bloco de rastreabilidade; o PDF leva o bloco em cada página (princípio 1). Exportação de dados da Conta (9) está em C3 e cobre Empresas atendidas, Itens, Classificações e Simulações. O PDF leva, no cabeçalho, o **nome do escritório e o CRC** informados em C1 (68, Q14); o logo entra depois da marca.

### 7.7 Tabelas possivelmente desatualizadas

Quando a sincronização das Versões das tabelas não conclui com sucesso por mais tempo do que o esperado, o contador é avisado (Q11, princípio 4): uma faixa junto da Versão das tabelas, em T1, T2, T4, I2, I6, S2 e S4, U3 e nos PDFs e planilhas gerados nessa condição, com a data da última sincronização bem-sucedida e a Versão usada. A faixa **não bloqueia** nada. "Mais tempo do que o esperado" é **mais de 48 horas sem sincronização bem-sucedida** (a sincronização é diária: um ciclo perdido não avisa, dois avisam); sem nenhuma sincronização registrada, conta a carga da Versão mais recente. O critério é da API (`GET /tabelas/sincronizacao`, campo `desatualizada`) e a data da faixa é a da última sincronização bem-sucedida.

## 8. Rastreabilidade: histórias e telas

### 8.1 Cobertura por história

Gerado a partir do inventário da seção 3.3 e conferido por script no momento da escrita.

Das 100 histórias, 100 aparecem em ao menos uma tela. **2 não têm tela alguma: 41 e 55.** A história 42 só tem o efeito visto pelo contador (7.7); o alerta ao dono não tem tela. Detalhe em 8.2.

| História | Telas |
|---|---|
| 1 | A1, A4 |
| 2 | A1, A4 |
| 3 | A3 |
| 4 | A5, A6 |
| 5 | A4, C1 |
| 6 | A4 |
| 7 | C1 |
| 8 | C3, C4 |
| 9 | C3 |
| 10 | P3, P4, A1, C3 |
| 11 | A1, A2, C3 |
| 12 | P1, P2, A1 |
| 13 | P2, E1, E2, C2 |
| 14 | P2, C2 |
| 15 | C2 |
| 16 | C2 |
| 17 | N1, C2 |
| 18 | C2 |
| 19 | I1, N1, C2 |
| 20 | C2, AD1 |
| 21 | AD1 |
| 22 | AD2 |
| 23 | I1, I2, I6, AD2 |
| 24 | E1, E2 |
| 25 | E2, E4 |
| 26 | E2 |
| 27 | E4 |
| 28 | E1 |
| 29 | E1, E4 |
| 30 | E1, E3, S1 |
| 31 | I1, I3 |
| 32 | I4 |
| 33 | I5 |
| 34 | I1, I2, I3 |
| 35 | I1 |
| 36 | T1, T2, T3 |
| 37 | T1, T2, T3, T4 |
| 38 | T4, T5 |
| 39 | T6, N1 |
| 40 | E3, I2, S4, T1, T4, U3 |
| 41 | sem tela (ver 8.2) |
| 42 | T1, T4 (só o efeito para o contador; o alerta ao dono não tem tela, ver 8.2) |
| 43 | I2, I6 |
| 44 | I2, I6 |
| 45 | I2, I6, T3 |
| 46 | I2, I6 |
| 47 | I1, I2, I6 |
| 48 | I2, M5 |
| 49 | I2, M5 |
| 50 | I2 |
| 51 | I2 |
| 52 | I1, I5 |
| 53 | I6 |
| 54 | I2, I6 |
| 55 | sem tela (ver 8.2) |
| 56 | S2, S3, S4 |
| 57 | S4 |
| 58 | S2 |
| 59 | I2, S2, S4 |
| 60 | S1, S4 |
| 61 | S1, S5 |
| 62 | S1, S4 |
| 63 | R1 |
| 64 | R1 |
| 65 | R2, R3, R4 |
| 66 | R2, R5 |
| 67 | R1, R3, R4, R5 |
| 68 | C1, R1, R4, R5 |
| 69 | P6 |
| 70 | U2 |
| 71 | U3 |
| 72 | U3 |
| 73 | U3 |
| 74 | U3 |
| 75 | U3 |
| 76 | U1 |
| 77 | U3 |
| 78 | U3 |
| 79 | N1, U2, U3 |
| 80 | C2, U1, U2 |
| 81 | C6 |
| 82 | P7 |
| 83 | P7 |
| 84 | P8 |
| 85 | P8 |
| 86 | P7, C6 |
| 87 | P7 |
| 88 | P7 |
| 89 | C2, C6 |
| 90 | L1 |
| 91 | N1, L1 |
| 92 | T7 |
| 93 | S2, T7 |
| 94 | A1, A4, M1 |
| 95 | M2, M3, M4, M5, M6, M7 |
| 96 | M5 |
| 97 | N1, M8 |
| 98 | C2, M9 |
| 99 | C2, M9 |
| 100 | M6 |

### 8.2 Histórias sem tela

**Sem tela de produto nesta trilha: sincronização das tabelas** (parte do painel do dono que a administração mínima não cobre). As histórias 20 a 23 ganharam AD1 e AD2 por decisão do Douglas (protótipos na #15).

| História | Resumo | Efeito na tela do contador |
|---|---|---|
| 41 | Importar e sincronizar tabelas | T4 lista as Versões geradas |
| 42 | Alertar falha de sincronização | Q11 decidiu que o contador vê o aviso de tabelas possivelmente desatualizadas (7.7); o alerta ao dono (AD3) não tem tela |

Consequência: o dono acompanha a sincronização por logs e pelo alerta até AD3 existir; AD3 só marca o lugar.

**Comportamento sem tela própria:**

| História | Onde se manifesta |
|---|---|
| 55 (reaproveitar resposta idêntica) | invisível ao contador; custo e cache são de servidor. Se importar ao contador (por exemplo "resposta reaproveitada"), é decisão nova |
| 82, 83, 87, 88 (API, OpenAPI, Versão em toda resposta e fixável) | só em P7 (documentação) e nas respostas da própria API; não há tela de produto |
| 86 (limites e cabeçalhos por Plano) | cabeçalhos HTTP, documentados em P7, com o consumo em C6 |
| 89 (Plano de API) | aparece em C2 e C6 como lugar reservado; preço e regras indefinidos |
| 40 (todo resultado mostra a Versão das tabelas) | transversal: regra do bloco de rastreabilidade (7.1), não uma tela |

### 8.3 Telas sem história

| Tela | Por que existe |
|---|---|
| P5 Ajuda | Modo Read de `PRODUCT.md`; apoia 54, 57 |
| C5 Preferências | Densidade ajustável (`pesquisa-identidade.md` §3) e desligar atalhos de uma tecla (WCAG 2.1.4); sem história que a peça |
| N1 Central de avisos | Inferida de 17, 19, 39, 79, 91 e 97, que pedem "ser avisado" sem dizer onde |
| Paleta de comandos e seletor de Empresa | Navegação transversal (tarefa 2), sem história própria |
| E3 Visão geral | Estende 30 ("tudo do cliente num lugar") com a lista do que pede atenção |
| T6 Impacto de uma Versão | Estrutura 39 em uma tela de revisão por Empresa atendida |
| I5 Resultado da importação | Persistência do resultado (33) com URL própria |

## 9. Decisões tomadas

O Douglas pode reverter qualquer uma; elas existem para o desenho andar.

| ID | Decisão | Por quê |
|---|---|---|
| D1 | Barra superior mais abas da Empresa atendida; sem barra lateral. | Poucos destinos globais (menos de sete); a Empresa atendida é o único escopo profundo. |
| D2 | Empresa ativa vem do caminho da URL; fora dele o seletor mostra a última como retorno. | Estado na URL e várias abas sem ambiguidade. |
| D3 | Id opaco da Empresa atendida no caminho, nunca o CNPJ; a paleta preserva a seção ao trocar de Empresa. | URLs vão para histórico, logs e `Referer` (Q4); retomada do ponto de trabalho. |
| D4 | Data consultada nas tabelas resolve para uma Versão; a URL carrega `versao`. | A Versão é a unidade rastreável (princípio 1); data é conveniência. |
| D5 | `a-revisar` é subconjunto de `sugerida`; as contagens dizem "N sugeridas, das quais M a revisar". | Mantém os dois estados do glossário e a marca "a revisar" da spec. |
| D6 | Central de avisos na web mais banners contextuais; e-mail e push são canais extras. | Os avisos precisam de um lugar persistente; canal externo é decisão de outra etapa. |
| D7 | Mestre-detalhe em Itens e em divergências da Auditoria; a página inteira é a mesma tela. | Volume e teclado: revisar sem perder a lista. |
| D8 | Recurso do Pro aparece com marca e explicação no Gratuito, não some. | Limites honestos e descoberta do recurso (80). |
| D9 | `Enter` abre; `c` confirma e só age no Item aberto; sem confirmação em lote. | Princípio 2; confirmação em lote não está na spec. |
| D10 | Retorno do checkout do Stripe não tem tela: banner em C2 com estado "processando" até o webhook chegar. | O estado da Assinatura vem só de webhooks (spec). |
| D11 | Classificação e Simulação avulsas ficam sob "Avulsas", fora da Empresa atendida. | São consultas sem Empresa (53, 56); salvar leva à Empresa. |
| D12 | Conta com e-mail não confirmado não acessa o painel; vê A3. | História 3. |

## 10. Suposições

1. Conta não confirmada não entra no painel (D12); o login Google com e-mail verificado dispensa a confirmação.
2. Login Google com e-mail **não verificado** não cria nem liga Conta (6); só orienta a usar e-mail e senha. A spec diz que não liga; não diz se cria.
3. Sem Assinatura ativa, a Conta não é excluída: cancelar antes (8).
4. No Gratuito acima do limite, **editar** o existente continua; só **criar** é bloqueado (18).
5. Aviso de limite próximo em 80% do consumo mensal (19) e no esgotamento.
6. Pedidos de Classificação resolvidos por regra seguem permitidos com o limite de gasto de IA atingido (23), pois não gastam IA.
7. A Empresa recém-cadastrada sem Itens é o caso comum e destaca Importar planilha (carteiras grandes) ao lado de Novo Item.
8. No app, a notificação de Auditoria concluída abre um resumo e remete à web (a spec do app, 95, não lista Auditoria); o detalhe é da #19.
9. Atalhos e ordem de frequência das tarefas (herdadas de `PRODUCT.md`) não têm pesquisa por trás.
10. O consumo do limite conta por Classificação concluída, inclusive em "classificar todos" (Q10).
11. Auditoria de documento com data anterior à primeira Versão guardada fica "não conferido", com o motivo (Q6).
12. O dono vê e-mail, Plano e uso de IA das Contas em AD1 e AD2, mas não vê Empresas atendidas, Itens nem resultados do contador.

## 11. Decisões do Douglas

Respostas dadas na aprovação do PR #67 às perguntas da primeira versão. Cada uma indica o que mudou no desenho.

| ID | Decisão | O que mudou |
|---|---|---|
| Q1 | O app é detalhado só na #19. | M1 a M9 ficam no nível de mapa; plataforma de `PRODUCT.md` reavaliada na #19. |
| Q2 | Pro a R$ 99 por mês, sem plano anual e sem teste automático no MVP. | P2 e C2 mostram Gratuito e Pro com o preço, sem alternância anual nem chamada de teste. Os limites do Pro seguem indefinidos. |
| Q3 | Os limites do Simulador público são decididos na #17. | **Decididos** em `prototipos-onda2.md`: até 3 linhas, enquadramento em lista de quatro (sem NCM, NBS nem IA), transição 2026 a 2033 com Versão e premissas, sem memória de cálculo, base legal por dispositivo, PDF nem Conta; 10 Simulações por hora por navegador. |
| Q4 | Id opaco na URL, nunca o CNPJ (URLs vão para histórico, logs e `Referer`). | Todas as rotas usam `:empresaId`; regra 5.1 (2) e D3 reescritas; o CNPJ só trafega no corpo e no estado da página. |
| Q5 | Criar a ação "Manter confirmada, revisada na Versão X", registrada no histórico, sem novo estado. | Ação em I2 e T6 e fluxo 13.6; `GLOSSARY.md` atualizado na definição de Classificação (registro de revisão; continua confirmada). |
| Q6 | A Auditoria usa a Versão das tabelas vigente na data do documento. | 6.10, fluxo 13.5 e suposição 11; relatório lista as Versões distintas. |
| Q7 | Sem confirmação em lote; confirmar só o Item aberto; `Enter` abre. | Já era assim (D9); sem mudança. |
| Q8 | Manter `Ctrl/⌘ K`. | Sem mudança; a interceptação do atalho continua a verificar no protótipo. |
| Q9 | Busca global de códigos fora da onda 1. | Sem mudança. |
| Q10 | "Classificar todos" é job no worker, padrão 7.3. | 7.3 e suposição 10; wireframe de Itens já mostra a tarefa em segundo plano. |
| Q11 | Sim: aviso ao contador quando as tabelas podem estar desatualizadas (princípio 4). | Novo padrão 7.7; história 42 ganha efeito em T1 e T4; faixa nos wireframes de Itens, Simulação e Tabelas. |
| Q12 | Empresas atendidas arquivadas contam no limite do Gratuito. | 6.1, 7.4 e wireframe de Empresas. |
| Q13 | Consultas avulsas consomem o limite mensal. | 6.4, 6.6 e 7.4. |
| Q14 | PDFs com nome do escritório e CRC; o logo depois da marca. | C1 recebe nome do escritório e CRC; 7.6 e R1. |
| Q15 | O Gratuito vê a aba Auditorias com marca Pro e explicação. | Já era assim (D8); confirmado. |
| Adicional | Tela mínima de administração cobrindo as histórias 20 a 23, para os protótipos da onda 1 (#15). | AD1 e AD2 no mapa (3.3), hierarquia em 6.13, rotas em 5.2; AD3 segue reservada. |

**Pendências que continuam** (sem decisão do Douglas ainda):

1. ~~Limites do Pro~~ (decididos na revisão do PR #75: Empresas atendidas e Simulações ilimitadas, 1.000 Classificações com IA por mês, histórico completo de Versões das tabelas; a página de preços os mostra).
2. ~~Limites do Simulador público (#17)~~ (decididos nos protótipos da onda 2, a aprovar) e detalhe do app (#19).
3. ~~Critério de "tabelas possivelmente desatualizadas" (7.7)~~ (decidido na #24: mais de 48 horas sem sincronização bem-sucedida, calculado pela API).
4. ~~Política de Itens duplicados e limites de tamanho do arquivo e de linhas na importação (13.3)~~ (decididos na #29: 2 MB e 5.000 linhas, recusa do arquivo inteiro acima disso; duplicado = mesma descrição e mesmo NCM ou NBS, rejeitado com o motivo; importação síncrona, sem job; ver `docs/arquitetura/importacao.md`).
5. Preço do Plano de API (89).

## 12. Termos fora do glossário

O `GLOSSARY.md` não traz estes termos, que a spec ou `PRODUCT.md` usam e que este documento precisou citar. Nenhum foi adicionado ao glossário; a decisão é do Douglas antes de entrar em interface ou código.

| Termo | Onde aparece | Observação |
|---|---|---|
| Cenário | R2, R3, R4 (spec, onda 2) | Entrou no `GLOSSARY.md` na #17, com Projeção da Empresa, Carga atual e Simulador da Reforma |
| Simulador da Reforma | P6, R1 a R5 (spec) | Entrou no `GLOSSARY.md` na #17 |
| Divergência | U3 (`PRODUCT.md`) | |
| Base legal | todo resultado (`GLOSSARY.md` usa dentro de Classificação) | |
| Memória de cálculo | S4 (`GLOSSARY.md` usa dentro de Simulação) | |
| Lote | L1 (spec, onda 4) | |
| Chave de API | C6 (spec, onda 4) | |
| Documento fiscal | U3 | A spec diz "documento" |
| Relatório | U3 | |
| "a revisar" | I1, I2 | Marca da spec sobre sugerida, não um estado do glossário |
| "afetado por nova Versão" | I1, T6 | Marca proposta neste documento, não está na spec |
| Revisão registrada | I2, T6 | Entrou no `GLOSSARY.md`, na definição de Classificação (Q5) |
| Avulsa | I6, S3 | Rótulo de navegação proposto |

Também não usados nas telas, por constarem em _Avoid_ do glossário: Usuário, cliente (para Empresa atendida; "cliente final" do contador é público de `PRODUCT.md` e aparece só como público), Escritório, base (para Versão), release, cálculo e estimativa (para Simulação), enquadramento, conferência e validação (para Auditoria). "Verificar" e "estrutura (XSD)" nomeiam o passo técnico da Auditoria sem usar o termo evitado. O uso do verbo "conferir" na copy continua aberto em `PRODUCT.md`.

## 13. Fluxos

Cada fluxo cita as histórias e nomeia as telas. Estados de erro e de limite estão no diagrama quando mudam o caminho.

### 13.1 Cadastro e login

```mermaid
flowchart TD
  V["Visitante em P1 ou P2"] --> A1["A1 Cadastro"]
  A1 -->|"lê termos e privacidade (10) em P3 e P4"| A1
  A1 -->|"e-mail e senha, aceite explícito dos termos (1, 11)"| A3["A3 Confirmar e-mail (3)"]
  A1 -->|"Google"| G{"E-mail do Google verificado?"}
  G -->|"não (6)"| GE["A1 ou A4: mensagem de que o e-mail não foi verificado; usar e-mail e senha"]
  G -->|"sim, Conta nova"| A2["A2 Aceite dos termos (11)"]
  G -->|"sim, e-mail já cadastrado (5)"| ENT["Entra na mesma Conta"]
  A2 --> ENT
  A3 -->|"link do e-mail válido"| OK["A3 verificado"]
  A3 -->|"link inválido ou expirado"| RE["A3 reenviar"]
  RE --> A3
  OK --> A4["A4 Entrar"]
  A4 -->|"credenciais"| ENT
  A4 -->|"e-mail não confirmado"| A3
  A4 -->|"esqueci a senha (4)"| A5["A5 Recuperar senha"]
  A5 -->|"sempre a mesma resposta, exista ou não a Conta"| A6["A6 Redefinir senha, link do e-mail"]
  A6 --> A4
  ENT -->|"rota pedida em proximo, senão"| E1["E1 Empresas atendidas"]
  E1 -->|"carteira vazia"| E2["E2 Nova Empresa atendida"]
```

Pontos de informação: no Plano Gratuito não há cartão (12); o cadastro diz isso e mostra os limites (13). O aceite dos termos tem data registrada (11) e a data aparece em C3. Em A4, a mensagem para credenciais inválidas não revela se o e-mail existe. Sair de todos os dispositivos (7) está em C1.

### 13.2 Empresa atendida, Item, Classificação, Simulação

É o fluxo que o teste ponta a ponta da spec cobre. Mostra o caminho feliz e as saídas de cada passo.

```mermaid
flowchart TD
  E1["E1 Empresas atendidas"] -->|"Cadastrar, ou Ctrl/⌘ K com um CNPJ"| E2["E2 Nova Empresa atendida"]
  E2 -->|"CNPJ inválido ou baixado (26)"| E2
  E2 -->|"limite do Plano (13)"| C2["C2 Plano e uso"]
  E2 -->|"dados públicos preenchidos, editáveis (25, 27)"| E3["E3 Visão geral"]
  E3 --> I1["I1 Itens"]
  I1 -->|"novo Item (31)"| I3["I3 Novo Item"]
  I1 -->|"importar (32)"| I4["I4 Importar planilha"]
  I3 --> I1
  I4 --> I1
  I1 -->|"abre o Item (Enter)"| I2["I2 Painel do Item"]
  I2 -->|"pedir Classificação (43), p"| CL{"Pipeline de Classificação"}
  CL -->|"tabela com resposta única (44)"| SR["Sugerida, origem regra"]
  CL -->|"IA com base legal (45)"| SI["Sugerida, origem IA"]
  CL -->|"saída inválida ou confiança baixa (47)"| AR["Sugerida e a revisar"]
  CL -->|"limite de Classificações ou de gasto de IA (13, 23)"| BL["Bloqueio no ponto de uso, ler continua"]
  SR --> DEC["Decisão do contador (54)"]
  SI --> DEC
  AR --> DEC
  DEC -->|"corrigir (49), e"| DEC
  DEC -->|"confirmar (48), c"| CF["Confirmada, com Conta e data"]
  CF -->|"reabrir (50), r"| SI
  CF -->|"Simular este Item (58)"| S2["S2 Nova Simulação"]
  I1 -->|"classificar todos (52), Shift+C"| TB["Tarefa em segundo plano"]
  TB --> I1
  S2 -->|"Item apenas sugerido (59)"| AV["Aviso no formulário e no resultado"]
  S2 -->|"Simular, Ctrl/⌘ Enter (56)"| S4["S4 Resultado e memória de cálculo (57)"]
  AV --> S4
  S4 -->|"salvar (60)"| S1["S1 Simulações"]
  S4 -->|"exportar PDF e planilha (62)"| EX["Arquivo com Versão e base legal"]
  S1 -->|"Versão desatualizada (61)"| S5["S5 Refazer e comparar"]
```

Pontos de informação: em todos os nós de Classificação a Versão das tabelas está visível (40); a decisão (`c`) só existe no painel aberto com a base legal à vista; o histórico (51) registra cada passo. O **primeiro uso** desse caminho acontece em E1 vazia, I1 vazia e S2 sem Itens classificados, e cada vazio oferece a ação seguinte do fluxo.

### 13.3 Importação de planilha

```mermaid
flowchart TD
  I1["I1 Itens"] -->|"importar (32), i"| I4a["I4 Arquivo"]
  I4a -->|"formato fora de CSV e XLSX, vazio ou grande demais"| ER1["Erro no próprio passo, mantém a tela"]
  I4a -->|"arquivo lido"| I4b["I4 Mapeamento de colunas, prévia das primeiras linhas"]
  I4b -->|"descrição não mapeada"| I4b
  I4b -->|"Importar"| PR["Processando, com progresso"]
  PR --> I5["I5 Resultado: lidas, aceitas, rejeitadas (33)"]
  I5 -->|"rejeitadas, com linha e motivo"| EXR["Exportar rejeitadas para corrigir a planilha"]
  EXR --> I4a
  I5 -->|"aceitas sem Classificação"| CT["Classificar os Itens sem Classificação (52)"]
  CT --> I1
  I4a -->|"onda 4, modo lote (90)"| LT["Classificação em lote em segundo plano"]
  LT --> L1["L1 Lote: resumo de sugeridos e a revisar (91)"]
  L1 --> I1
```

Pontos de informação: o resultado tem URL própria e continua acessível depois de sair da tela; a política para Itens duplicados (mesma descrição e NCM ou NBS: a linha é rejeitada com o motivo) e os limites (2 MB e 5.000 linhas, a planilha maior é recusada inteira) foram decididos na #29 e estão em `docs/arquitetura/importacao.md`. Importar não cobra Classificações do limite do Plano; classificar sim.

### 13.4 Assinatura

Estados e transições da Assinatura. O estado só muda por webhook do Stripe (spec); a interface mostra "processando" até ele chegar.

```mermaid
stateDiagram-v2
  [*] --> Gratuito: cadastro sem cartão (12)
  Gratuito --> Processando: Assinar o Pro, checkout do Stripe (14)
  Processando --> ProAtivo: webhook confirma
  Processando --> Gratuito: checkout cancelado ou pagamento recusado
  ProAtivo --> PagamentoPendente: falha de cobrança (17)
  PagamentoPendente --> ProAtivo: cartão atualizado e cobrança paga
  PagamentoPendente --> Gratuito: prazo esgotado
  ProAtivo --> ProCancelado: cancelar no portal do assinante (15, 16)
  ProCancelado --> ProAtivo: renovar antes do fim
  ProCancelado --> Gratuito: fim do período pago
  Gratuito --> GratuitoAcimaDoLimite: dados acima dos limites (18)
  ProAtivo --> ProAtivo: trocar cartão, ver faturas (15)
  ContaDeTeste --> Gratuito: concessão revogada (21)
  [*] --> ContaDeTeste: Plano concedido pelo dono (20)
```

```mermaid
flowchart TD
  C2["C2 Plano e uso"] -->|"Gratuito: Assinar o Pro (14)"| CK["Checkout do Stripe, fora do Conferai"]
  CK -->|"sucesso"| C2p["C2 com estado processando; atualiza sozinha até o webhook"]
  CK -->|"cancelou ou recusou"| C2e["C2 com aviso de que nada foi cobrado"]
  C2p -->|"webhook chegou"| C2a["C2 Pro ativo, limites novos"]
  C2a -->|"Gerenciar Assinatura (15)"| PT["Portal do assinante, fora do Conferai: cartão, faturas, cancelar"]
  PT -->|"cancelou (16)"| C2c["C2: Pro até a data; limites do Pro mantidos até lá"]
  PT -->|"volta ao Conferai"| C2a
  C2a -->|"cobrança falhou (17)"| PP["Banner em todo o painel com a data limite e Atualizar cartão"]
  PP -->|"Atualizar cartão"| PT
  PP -->|"prazo esgotado"| C2g["C2: Gratuito. Dados visíveis, só criar novos bloqueia (18)"]
  C2c -->|"fim do período"| C2g
  C2g -->|"Assinar novamente"| CK
```

Pontos de informação: o aviso de limite próximo (19) e o bloqueio acima do limite (18) estão em 7.4. Conta de teste (20, 21) mostra "Plano concedido manualmente" sem portal do assinante. No app, C2 vira M9 e não vende: diz o Plano e remete à web (98, 99).

### 13.5 Auditoria (onda 3)

```mermaid
flowchart TD
  E["Aba Auditorias da Empresa atendida"] --> U1["U1 Auditorias: histórico por período (76)"]
  U1 -->|"Gratuito (80)"| PRO["Explicação do recurso Pro e ação para C2"]
  U1 -->|"Nova Auditoria"| U2["U2 Enviar XML de NF-e ou NFS-e, vários ou ZIP (70)"]
  U2 -->|"arquivo inválido, ZIP vazio ou grande demais"| U2
  U2 -->|"enviar"| JOB["Tarefa em segundo plano (79), pode sair da tela"]
  JOB -->|"documento: XML mal formado ou fora do XSD (71)"| NC["Documento com erro de estrutura, listado"]
  JOB -->|"Item sem Classificação confirmada"| NC2["Documento não conferido neste ponto, dito no relatório"]
  JOB -->|"documento com data anterior à primeira Versão"| NC2
  JOB -->|"conferido, na Versão vigente na data do documento (Q6)"| CMP["Compara itens com a Classificação confirmada (72) e valores com a Simulação esperada (73)"]
  JOB -->|"concluída"| NT["Aviso em N1 (79)"]
  NC --> U3
  NC2 --> U3
  CMP --> U3["U3 Relatório de divergências por documento e item, com gravidade e base legal (74)"]
  NT --> U3
  U3 -->|"item fora do catálogo (75)"| AD["Adicionar Item com Classificação sugerida"]
  AD --> I2["I2 Item no catálogo"]
  U3 -->|"NFS-e (78)"| DAN["Gerar DANFSe em PDF"]
  U3 -->|"exportar (77)"| EX["PDF e planilha com Versão e base legal"]
  U3 --> U1
```

Pontos de informação: o relatório nunca soma documentos "não conferidos" aos conformes (princípio 4); cada divergência cita a base legal e a Versão usada (40); o painel do documento permite chegar ao Item correspondente em I2 para corrigir a Classificação e refazer a Auditoria.

### 13.6 Nova Versão das tabelas afetando Itens confirmados

```mermaid
flowchart TD
  SY["Sincronização diária das tabelas (servidor)"] -->|"sem mudança"| FIM["Nada para o contador"]
  SY -->|"mudou: grava nova Versão das tabelas"| DF["Calcula o que mudou e os Itens confirmados afetados"]
  DF -->|"nenhum Item confirmado afetado"| T4["T4 lista a nova Versão, sem aviso"]
  DF -->|"há Itens afetados (39)"| N1["N1 Aviso: nova Versão afeta N Itens em M Empresas atendidas"]
  N1 --> T6["T6 Impacto: Itens afetados por Empresa atendida"]
  N1 -->|"banner em I1 da Empresa afetada"| I1["I1 Itens filtrada por afetadosPor"]
  T6 -->|"Revisar na Empresa"| I1
  T6 -->|"o que mudou"| T5["T5 Comparar Versões (38)"]
  I1 --> I2["I2 Painel do Item: mudança, Classificação confirmada na Versão antiga"]
  I2 -->|"Reabrir (50)"| SUG["Volta a sugerida; pedir nova Classificação"]
  SUG --> I2b["Corrigir e confirmar (48, 49), na Versão nova"]
  I2 -->|"Manter confirmada, revisada na Versão X"| MANT["Registra a revisão no histórico (51)"]
  I2b --> S1["S1: Simulações com Versão antiga marcadas desatualizadas (61)"]
  MANT --> S1
```

Pontos de informação: a Classificação **permanece confirmada** até o contador agir; o Item ganha a marca "afetado por nova Versão" (não é um estado). Simulações salvas na Versão anterior ganham o indicador de desatualizada e a ação de refazer e comparar (61). O aviso nunca reabre nada sozinho. "Manter confirmada, revisada na Versão X" (Q5) registra a Conta, a data e a Versão no histórico, mantém a Classificação confirmada e tira o Item da lista de afetados por aquela Versão; uma Versão posterior que o afete volta a marcá-lo.

## 14. Revisão cruzada (Hallmark, modo auditoria)

Skill `hallmark` (versão fixa em `.claude/skills/hallmark`, v2.0.0) em modo `audit`, sem redesenhar, sobre este documento e os wireframes. O documento é do Impeccable; a revisão é do Hallmark (ADR 0006).

**O que foi rodado**

- `sloplint.mjs wireframes --scope app` (tier estático) nos 14 arquivos de `docs/design/wireframes/`. Antes das correções: 2 FAIL, 3 REFLEX, 38 WARN. Depois: 1 FAIL, 1 REFLEX, 1 WARN (todos em "Conflitos" ou "Recusados").
- **Tier de render, na atualização.** O esqueleto (#66) trouxe o `puppeteer-core`, e o `sloplint --render` passou a rodar a 320, 375, 414, 1024 e 1280 px. Primeira passada: 34 FAIL, 87 REFLEX, 5 WARN. Depois das correções 11 e 12 abaixo: 1 FAIL (C1), 17 REFLEX (16 de links que quebram de linha em 320 e 375 px, recusados em 4, e 1 do 38iii, recusado em 2) e 6 WARN (F7 e tabelas que rolam na horizontal em 375 px, recusados em 1 e 5).
- Na primeira rodada o tier de render **não rodou** (sem `puppeteer-core`); a conferência foi visual, à mão, com Chrome headless em 1440 px (esquema escuro, o que mostrou o tema escuro funcionando). A conferência em 390 px ficou inconclusiva, e foi substituída pelo tier de render descrito acima.
- Leitura do documento contra as regras de tela de trabalho do Hallmark (`flow.md`, "App screens": barra lateral só acima de cerca de sete destinos, quatro estados por região, estado na URL, ação destrutiva desfeita ou confirmada, modal por último, tabelas antes de cartões, sem eyebrow, sem rótulo em caixa alta espaçada, sem emoji, sem métrica inventada) e contra `PRODUCT.md`.
- **Limite:** quem auditou é o mesmo agente que escreveu. Não é uma revisão independente; os achados recusados e os conflitos merecem a leitura do Douglas.

**Aceitos e corrigidos**

| # | Achado | Correção |
|---|---|---|
| 1 | FAIL 50: rota longa em título sem quebra de linha | `overflow-wrap` nos títulos e em `code` |
| 2 | 49: rótulos longos de botão sem `nowrap` | `nowrap` em botões e no seletor; o seletor quebra abaixo de 40 rem |
| 3 | REFLEX 26b: sem `:active` nem `:disabled` | Estados adicionados (borda tracejada no desabilitado, não só cor) |
| 4 | F1: aspas retas em texto | Aspas tipográficas |
| 5 | F23: página sem meta description | Adicionada em todas |
| 6 | F3: títulos sem `text-wrap: balance` | Adicionado |
| 7 | Render: `kbd` ilegível dentro do botão primário; lista numerada da memória de cálculo fora da caixa; coluna "Versão das tabelas" cortada na lista de Itens | Contraste do `kbd`, recuo da lista, colunas Estado e Origem fundidas e padding menor |
| 8 | Documento: telas das ondas 2 a 4 sem os estados de região (carregando, vazio, erro) | Estados acrescentados em 6.10 a 6.12 |
| 9 | Documento: rótulos de diagrama com ponto médio, padrão que a regra 63 proíbe em texto de interface e que poderia virar rótulo de navegação | Trocados por vírgula |
| 10 | Documento: afirmei colisão do `Ctrl/⌘ K` com o Firefox sem ter verificado | Reescrito como risco a verificar no protótipo; `aria-keyshortcuts` incluído |
| 11 | Render: FAIL 34, link de pular conteúdo a 16 mil px fora da tela; FAIL 34, rolagem horizontal da página causada por texto oculto de cabeçalho de tabela posicionado fora da região rolável; FAIL 34, itens de menu fechado medidos fora da tela; FAIL 49a, botão longo quebrando a 320 px | Técnica de texto oculto com `clip-path`, `position: relative` nas regiões roláveis, menu fechado sem caixa, rótulo do botão encurtado |
| 12 | Render: REFLEX 72, lista do histórico escondida em `details` fora da caixa; `pnpm lint` do CI (Biome) reprovava HTML e CSS dos wireframes (âncoras `#`, `aria-label` em `span`, papéis ARIA redundantes, formatação) | Histórico visível na caixa; âncoras com destino nomeado; papéis ARIA trocados por elementos semânticos; arquivos formatados pelo Biome |

**Recusados**

| # | Achado | Por que recusado |
|---|---|---|
| 1 | F7: mesma receita de contêiner em 7 seletores | Wireframe uniforme em cinza é o propósito. A variação por papel (peso, raio, preenchimento) é do `DESIGN.md`. |
| 2 | REFLEX 38iii: palavra acentuada em título (`.n`) | É o marcador numérico de ordem de leitura dentro do título, anotação do wireframe e não destaque tipográfico. Os protótipos não o levam. |
| 3 | Sugestão de aplicar o Hallmark como construtor (tema, forma, hero) | Fora do modo `audit` e da issue (sem visual). |
| 4 | 49b: 16 links de texto quebram de linha a 320 e 375 px (itens de lista, células de tabela, texto corrido) | `nowrap` nesses links empurraria a página para rolagem horizontal (FAIL 34), que é pior; o nome do link é o conteúdo. Os links de navegação e de menu já não quebram. |
| 5 | F25: tabelas abrem com colunas fora da tela a 375 px | As tabelas rolam dentro de região focável por teclado; reempilhar linhas no celular é decisão do protótipo (o celular é consulta, não operação, `PRODUCT.md`). |

**Conflitos, sem decisão**

| # | Conflito | Quem decide |
|---|---|---|
| C1 | **Floor 20 (carimbo).** O Hallmark exige o carimbo na primeira linha do CSS; os wireframes não são uma construção do Hallmark e o carimbo registra tema, gênero e crítica que só existem depois do `DESIGN.md`. Hoje é o único FAIL. | Douglas: aceitar o FAIL como fora de escopo ou exigir carimbo (`shape: app screen`) |
| C2 | **Assinatura.** O Hallmark pede, em tela de trabalho, o objeto pelo qual a ferramenta é conhecida; a issue #13 proíbe visual. O candidato estrutural é o bloco de rastreabilidade (7.1), mas a forma é da #12. | `DESIGN.md` e #12 |
| C3 | **Ordem da trilha.** O ADR 0006 põe "arquitetura de informação e fluxos" **depois** do `DESIGN.md` e dos tokens; a issue #13 só depende da #10. Sem `DESIGN.md` o Hallmark não tem sistema travado (`design.md` é o primeiro sinal do pré-voo). O documento evita visual de propósito, mas a aprovação pode ser reavaliada depois do `DESIGN.md`. | Douglas |
| C4 | **Regra 46a (métrica inventada, Floor) contra números de exemplo.** Os wireframes usam "312 Itens", "47 sugeridos", "140 de [limite]" como exemplo declarado em cada página e no índice; `PRODUCT.md` usa a mesma forma ("312 Itens, 47 sugeridos, 3 divergentes") como exemplo de tom. Não é métrica do produto, mas a regra não distingue. Nenhum desses números pode ir a página pública. | Douglas |
| C5 | **Pontuação.** A regra 63 proíbe cadeias com ponto médio; a pesquisa (`pesquisa-identidade.md` §5.C) e o tom do `PRODUCT.md` usam o ponto médio no exemplo de direção A e C, e o `PRODUCT.md` deixa a pontuação "a decidir no `DESIGN.md`". Documento e wireframes usam vírgula. | `DESIGN.md` |
| C6 | **Entrevista de descoberta do Impeccable `shape`.** O comando prevê rodadas de pergunta; esta execução é não interativa. As lacunas viraram suposições (seção 10) e perguntas (seção 11), que fazem as vezes da rodada. | Douglas, ao ler 10 e 11 |

**Sem achado** (conferido e conforme): barra superior sem barra lateral (menos de sete destinos), tabs, migalhas e paleta como padrões conhecidos, modal só na paleta, estado de filtro, painel e Versão na URL, ação destrutiva desfeita ou confirmada, tabela antes de gráfico, sem eyebrow, sem rótulo em caixa alta espaçada, sem emoji, `:focus-visible`, link de pular conteúdo, rótulo em todo campo, `prefers-reduced-motion`, tema claro e escuro, cores só por token no `:root`, estado da Classificação dito em texto.

**Atualização depois das decisões do Douglas (Q1 a Q15)**

Foram refeitos o `sloplint --scope app` estático nos wireframes, com o mesmo resultado (1 FAIL, 1 REFLEX e 1 WARN: C1, recusado 2 e recusado 1), o tier de render (acima), a conferência dos diagramas e da cobertura das histórias, e o `pnpm lint` do CI, que passou a cobrir os wireframes. As decisões não resolvem C1 a C6; eles seguem sem decisão. A decisão Q4 (id opaco) é coerente com a regra de privacidade do projeto e não gera achado do Hallmark; o novo padrão 7.7 e a administração mínima não tiveram wireframe nesta rodada (AD1 e AD2 são da #15).
