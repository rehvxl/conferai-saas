# Módulo `avisos`

Central de avisos persistente por Conta (N1): tipos reutilizáveis, listagem, contagem de não lidos e detalhe dos Itens afetados por nova Versão das tabelas (#33). Código em `apps/api/src/avisos/`. Índice: [`docs/arquitetura.md`](../arquitetura.md). Fluxo de informação: [`docs/design/arquitetura-informacao.md`](../design/arquitetura-informacao.md) (N1, fluxo 13.6, Q5).

## Caminho principal: nova Versão afeta Itens confirmados

1. O módulo `tabelas` grava uma Versão nova (sincronização ou carga) e persiste o diff em `tabelas.diff_versao`.
2. Chama `enfileirarAvisosNovaVersao` (interface pública deste módulo), que enfileira o job `nova_versao_afeta_itens`.
3. O worker lê o diff e encontra Itens com Classificação **confirmada** cujo NCM/NBS ou cClassTrib consta como alterado ou removido no resumo.
4. Para cada Conta com pelo menos um Item afetado, grava **um aviso** (título e corpo com contagem de Itens e Empresas atendidas) e as linhas em `avisos.item_afetado`. Índice único parcial `(conta_id, versao_id)` torna o job **idempotente**.
5. A web usa `GET /avisos/{id}/itens-afetados`; as ações **Reabrir** e **Manter confirmada, revisada na Versão X** continuam no módulo `classificacao` (rotas já existentes).

## Rotas HTTP

- `GET /avisos` — lista com `lidos`, `tipo` e paginação.
- `GET /avisos/nao-lidos/contagem`
- `POST /avisos/{id}/marcar-lido`
- `POST /avisos/marcar-todos-lidos`
- `GET /avisos/{id}/itens-afetados` — só para `nova_versao_afeta_itens`.

Isolamento: `contaId` da sessão em todo `where`; aviso de outra Conta → 404.

## Tipos de aviso

| Tipo | Uso na onda 1 |
|---|---|
| `nova_versao_afeta_itens` | Job após diff de Versão nova |
| `tarefa_concluida` | Reservado (ex.: Classificar todos concluído, #79) |

## Interface pública

`enfileirarAvisosNovaVersao(sql, { versaoNovaId, versaoAnteriorId })` — única entrada usada por `tabelas` hoje.