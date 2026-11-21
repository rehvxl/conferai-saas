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

Só **uma** execução por worktree (arquivo `.verificar.lock` com o PID).

Infra do e2e de acesso: projeto Compose `conferai-<hash do caminho do worktree>`. Se já houver Postgres/Mailpit nas portas configuradas, reutiliza; se `5432`/`1025`/`8025` estiverem ocupadas por outro stack, tenta `55432`/`51025`/`58025` e exporta `DATABASE_URL`, `SMTP_URL` e `MAILPIT_URL` para o Playwright (como no CI). Se não der, falha rápido.

`docker compose pull` roda antes do `up` com `DOCKER_CONFIG` temporário (sem `credsStore`); o `up` usa `--pull never` e tempo-limite `VERIFICAR_LIMITE_COMPOSE_UP` (padrão 180 s). Só o stack deste projeto é derrubado no fim.

O e2e da pilha real exige o banco do oráculo (`packages/motor/oraculo/construir-jar.sh`, Java 25 ou Docker).

Variável `VERIFICAR_BASE` troca a ref usada para detectar mudanças (padrão `origin/onda-1`).

Antes de catálogo, protótipos e e2e, o script **espera** as portas de `apps/web/testes/e2e-portas.ts` (mais `61000`–`61002`) ficarem livres, até `VERIFICAR_ESPERA_PORTA` segundos (padrão 600), sem matar processos alheios. O `e2e-preparar.ts` da pilha real usa a mesma variável antes de subir servidores.

Cada etapa tem tempo-limite configurável (`VERIFICAR_LIMITE_<ETAPA>`, ex. `VERIFICAR_LIMITE_E2E=900` = 15 min); ao estourar, só a árvore de processos que o script iniciou recebe TERM/KILL e a tabela marca `tempo-esgotado`. Padrão global: `VERIFICAR_LIMITE_PADRAO` (600 s).

## `pnpm preparar-git`

Define `core.hooksPath` local para `.githooks`. O hook `commit-msg` chama `scripts/filtrar-msg-commit.sh`, que remove `Co-authored-by` e linhas do tipo `Generated with`.

Roda automaticamente no `postinstall` fora do CI. Se já houver outro `core.hooksPath` ou lefthook, o script não sobrescreve — integre o filtro manualmente.

Testes do filtro: `node --test scripts/commit-msg.test.mjs` (incluídos na etapa `hooks` de `pnpm verificar`).