# Módulo `sugestaoIa`

Sugestão de Classificação tributária por IA (Claude Haiku 5.5 ou simulador local), com cache exato de entrada, validação contra a Versão das tabelas e orçamento mensal em USD por Conta. O módulo `classificacao` consome `sugerirClassificacao`; esta rota interna existe para testes e integração futura.

Índice: [`docs/arquitetura.md`](../arquitetura.md). ADR: [`docs/adr/0004-classificacao-so-com-haiku-sem-gateway.md`](../adr/0004-classificacao-so-com-haiku-sem-gateway.md).

**Interface pública.** `servicos.sugestaoIa.sugerirClassificacao({ contaId, empresaAtendidaId, item, versaoTabelasId })` devolve a sugestão estruturada com `origem: 'ia'`, `aRevisar` e custo estimado. Não loga descrição, prompt nem resposta do modelo.

**Porta `modeloIA`.** Implementações `anthropic` (HTTP Messages API, tool use, cache de prompt no prefixo) e `simulado` (determinístico, corpus e tabelas). Padrão sem chave: simulado; em produção exige `ANTHROPIC_API_KEY` e recusa modo simulado.

**Cache.** Hash SHA-256 de `(descrição normalizada, ncm, nbs, versaoTabelasId, versaoPrompt)` em `sugestao_ia.cache_entrada`; sem cache semântico.

**Orçamento.** Soma mensal (fuso `America/Sao_Paulo`) em `sugestao_ia.orcamento_mensal`; limites padrão por Plano no código do módulo. Ao estourar: `orcamento_de_ia_atingido` (402).

**Rota.** `POST /sugestoes-ia/classificacao` (sessão, OpenAPI/Zod em `@conferai/contratos`).