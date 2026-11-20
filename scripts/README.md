# Scripts de desenvolvimento

## `pnpm verificar`

Executa `scripts/verificar-local.sh`, na ordem do [`.github/workflows/ci.yml`](../.github/workflows/ci.yml):

| Etapa | Quando |
| --- | --- |
| `install` | Só se faltar `node_modules` ou o lock estiver mais novo |
| `tipos`, `lint`, `hooks`, `test` | Sempre (exceto `--rapido`, que pula o restante) |
| `motor-oraculo`, `motor-diferencial` | Se `packages/motor` mudou em relação a `origin/onda-1`, ou com `--tudo` |
| `prototipos-build`, `playwright-install`, `catalogo`, `prototipos`, `e2e` | Bateria pesada (pulada em `--rapido`) |
| `app` | Se `apps/app` mudou, ou com `--tudo` |
| `catalogo-visual`, `prototipos-visual` | Regressão visual em Docker Linux (pulável com `--sem-visual`) |

Flags:

- `--rapido` — `install` (se preciso), `tipos`, `lint`, `hooks`, `test`
- `--sem-visual` — não roda `catalogo:visual` nem `prototipos:visual`
- `--tudo` — motor e app mesmo sem diff na base
- `--so <etapa>` — só uma etapa (nomes da tabela resumo)

Infra do e2e de acesso: sobe Postgres (`postgres:17`) e Mailpit (`axllent/mailpit`) com `docker compose`, nas mesmas imagens do CI, se nada já estiver ouvindo em `5432`. O projeto Compose é `conferai-verificar-<pid>`; só esse stack é derrubado no fim. Pulls de imagem pública usam um `DOCKER_CONFIG` temporário sem `credsStore` (contorna o helper do Docker Desktop).

O e2e da pilha real exige o banco do oráculo (`packages/motor/oraculo/construir-jar.sh`, Java 25 ou Docker).

Variável `VERIFICAR_BASE` troca a ref usada para detectar mudanças (padrão `origin/onda-1`).

## `pnpm preparar-git`

Define `core.hooksPath` local para `.githooks`. O hook `commit-msg` chama `scripts/filtrar-msg-commit.sh`, que remove `Co-authored-by` e linhas do tipo `Generated with`.

Roda automaticamente no `postinstall` fora do CI. Se já houver outro `core.hooksPath` ou lefthook, o script não sobrescreve — integre o filtro manualmente.

Testes do filtro: `node --test scripts/commit-msg.test.mjs` (incluídos na etapa `hooks` de `pnpm verificar`).