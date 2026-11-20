# Avaliação da Classificação com gabarito

Comando sob demanda que mede a qualidade do caminho regra → IA → validação, **fora do CI comum** (`CODING_STANDARDS.md`, seção Testes).

## Pré-requisitos

- Postgres com tabelas oficiais e corpus carregados (`docker compose up -d`, `pnpm --filter @conferai/api db:migrar`, `tabelas:carregar-inicial`, `corpus:carregar`).
- `DATABASE_URL` no `.env` da API.

## Rodar

```bash
pnpm --filter @conferai/api avaliar-classificacao
pnpm --filter @conferai/api avaliar-classificacao --gabarito meu-gabarito.csv
pnpm --filter @conferai/api avaliar-classificacao --provedor anthropic --sim
```

| Opção | Descrição |
| --- | --- |
| `--gabarito tabelas` | Padrão: NCM/NBS com cClassTrib único (regra), trechos LC 214 e NCM ambíguos |
| `--gabarito arquivo.csv` | Colunas: `descricao`, `ncm` ou `nbs`, `cClassTrib`, `cst`, `unidade` (opcional) |
| `--provedor simulado\|anthropic` | Padrão `simulado`. Anthropic exige `ANTHROPIC_API_KEY` e `--sim` após ver o custo estimado |
| `--limite N` | Avalia só os primeiros N casos |

## Ler o relatório

A saída imprime um resumo no terminal e grava `docs/avaliacao/<data>-<provedor>.md` (gerado localmente; não versionado por padrão).

Métricas:

- Acerto de **cClassTrib** e de **CST**
- Taxa **a revisar** e taxa **a revisar entre os errados**
- Confiança média em acertos e erros (só casos com IA)
- Custo estimado e tempo total
- Acertos separados por caminho esperado (regra vs IA)

Código em `apps/api/avaliacao/`. O módulo `classificacao` expõe `avaliarCaso` (mesmo fluxo da consulta avulsa, sem consumir Plano nem gravar histórico). O `sugestaoIa` aceita opções para ignorar orçamento e não registrar custo na avaliação.