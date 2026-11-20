# Módulo `sugestaoIa`

Sugestão de Classificação tributária por IA (Claude Haiku 5.5 ou simulador local), com cache exato de entrada, validação contra a Versão das tabelas e orçamento mensal em USD por Conta. O módulo `classificacao` consome `sugerirClassificacao`; esta rota interna existe para testes e integração futura.

Índice: [`docs/arquitetura.md`](../arquitetura.md). ADR: [`docs/adr/0004-classificacao-so-com-haiku-sem-gateway.md`](../adr/0004-classificacao-so-com-haiku-sem-gateway.md).

**Interface pública.** `servicos.sugestaoIa.sugerirClassificacao({ contaId, empresaAtendidaId, item, versaoTabelasId })` devolve a sugestão estruturada com `origem: 'ia'`, `aRevisar` e custo estimado. Não loga descrição, prompt nem resposta do modelo.

**Porta `modeloIA`.** Implementações `anthropic` (HTTP Messages API, tool use, cache de prompt no prefixo) e `simulado` (determinístico, corpus e tabelas). Padrão sem chave: simulado; em produção exige `ANTHROPIC_API_KEY` e recusa modo simulado.

**Cache.** Hash SHA-256 de `(descrição normalizada, ncm, nbs, versaoTabelasId, versaoPrompt)` em `sugestao_ia.cache_entrada`; sem cache semântico.

**Orçamento.** Soma mensal (fuso `America/Sao_Paulo`) em `sugestao_ia.orcamento_mensal`; limites padrão por Plano em `configuracao.ts`. Exceção por Conta em `sugestao_ia.evento_orcamento` (só acréscimo): o limite efetivo é o `limite_usd` do evento mais recente quando preenchido; senão o padrão do Plano. Ao estourar: `orcamento_de_ia_atingido` (402).

**Administração (AD2).** Só quem passa em `exigirAdministrador` (mesmo 404 das rotas `/admin/*` do `planos`):

| Rota | Papel |
|---|---|
| `GET /admin/uso/resumo` | Visão geral do mês: Contas por Plano, total de Classificações, chamadas de IA, custo, taxa de cache e taxa a revisar |
| `GET /admin/uso/contas` | Lista paginada com uso, custo, limite e situação por Conta (`periodo`, `plano`, `ordem=uso\|custo`) |
| `GET /admin/uso/contas/{contaId}` | Detalhe da Conta no mês com série diária de chamadas e custo |
| `PUT /admin/uso/contas/{contaId}/orcamento` | Ajusta o limite mensal em USD ou volta ao padrão (`limiteUsd: null`) |

Contratos: `packages/contratos/src/admin-ia.ts`. LGPD exporta `orcamentoPersonalizado` em `sugestao-ia.json`.

**Web (AD2, #35).** Com `API_URL`, `/admin/uso` lê da API: o resumo dá as Contas por Plano (`contasPorPlano`) e a lista traz a tabela, já ordenada (`ordem=uso|custo`) e paginada pela API, sem sort em memória. Cliente em `dominio/admin-uso.ts`; tradução para o protótipo em `dominio/fonte-api.ts` (`obterUsoDeIaDaApi`); porta `obterUsoDeIa` em `dominio/fonte.ts`. Sem `API_URL`, seguem os dados ilustrativos. Quem não é o dono recebe 404 na página e na API.

Tradução: o custo e o limite vêm com seis casas (`0.420000`) e a tela mostra duas no mínimo. A linha de uso não traz `criadaEm` (só a lista de AD1 mostra a data), então o tipo `ContaDeUso` deixa de fora. Ficam de fora:

- **Limite padrão do Plano** (seção "Limite de gasto de IA" do protótipo): a API não expõe o padrão nem tem rota para mudá-lo. Na tela integrada a seção não aparece.
- **Ajuste de orçamento**: a AD2 não tem controle por Conta, então não há server action (`acoes.ts`). O controle por Conta do protótipo está no detalhe de Contas e Planos (AD1), que ainda não liga `PUT /admin/uso/contas/{contaId}/orcamento` (é PUT, não PATCH). O `chamar` de `dominio/api.ts` aceita só GET, POST, PATCH e DELETE: ligar esse PUT pede estender esse tipo.
- **Totais e taxas** do resumo (`totalChamadasIa`, `custoEstimadoUsd`, `taxaCache`, `taxaARevisar`): o protótipo não os mostra.

E2e: `apps/web/testes/e2e.admin-uso.spec.ts`, na config principal. O uso entra pelo banco de teste (`sugestao_ia.chamada` e `sugestao_ia.orcamento_mensal`).

**Rota interna.** `POST /sugestoes-ia/classificacao` (sessão, OpenAPI/Zod em `@conferai/contratos`).