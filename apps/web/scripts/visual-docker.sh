#!/usr/bin/env bash
# Regressão visual do catálogo no mesmo ambiente do CI: Linux x64 com o Chromium do Playwright 1.65.1.
# As imagens de referência (testes/referencias) são desse ambiente; no macOS o texto sai diferente.
#
#   pnpm --filter @conferai/web catalogo:visual            confere as imagens versionadas
#   pnpm --filter @conferai/web catalogo:visual atualizar  regrava as imagens (revise o diff antes do commit)
set -euo pipefail

modo="${1:-testar}"
raiz="$(git rev-parse --show-toplevel)"
mkdir -p "$raiz/apps/web/testes/referencias" "$raiz/apps/web/test-results"

docker run --rm --platform linux/amd64 --ipc=host \
  -e MODO="$modo" -e CI=1 \
  -v "$raiz":/origem:ro \
  -v "$raiz/apps/web/testes/referencias":/saida \
  -v "$raiz/apps/web/test-results":/resultados \
  mcr.microsoft.com/playwright:v1.65.1-noble \
  bash -c '
    set -euo pipefail
    # Cópia sem node_modules do host: os binários nativos dele são de macOS.
    mkdir /work && cd /origem
    tar --exclude=node_modules --exclude=.git --exclude=.next --exclude=.turbo --exclude=apps/web/build \
        --exclude=apps/web/test-results --exclude=apps/web/playwright-report -cf - . | tar -xf - -C /work
    cd /work
    npm install -g pnpm@10.33.0 >/dev/null
    pnpm install --frozen-lockfile
    cd apps/web
    pnpm exec ladle build
    if [ "$MODO" = "atualizar" ]; then
      pnpm exec playwright test testes/visual.spec.ts --update-snapshots
      cp -r testes/referencias/. /saida/
    else
      pnpm exec playwright test testes/visual.spec.ts || { cp -r test-results/. /resultados/ 2>/dev/null; exit 1; }
    fi
  '
