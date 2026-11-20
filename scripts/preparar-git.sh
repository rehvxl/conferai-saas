#!/usr/bin/env bash
# Ativa os hooks versionados em .githooks (só neste repositório).
set -euo pipefail

raiz="$(cd "$(dirname "$0")/.." && pwd)"
cd "$raiz"

chmod +x .githooks/commit-msg scripts/filtrar-msg-commit.sh 2>/dev/null || true

hooks_atual="$(git config --local --get core.hooksPath 2>/dev/null || true)"

if [ -f lefthook.yml ] || [ -f .lefthook.yml ]; then
  echo "lefthook detectado: adicione o passo commit-msg que chama scripts/filtrar-msg-commit.sh."
  echo "Enquanto isso, core.hooksPath permanece como está (${hooks_atual:-padrão do Git})."
  exit 0
fi

if [ -n "$hooks_atual" ] && [ "$hooks_atual" != ".githooks" ]; then
  echo "core.hooksPath já é «$hooks_atual»; não sobrescrevo. Chame scripts/filtrar-msg-commit.sh no commit-msg desse gerenciador."
  exit 0
fi

git config --local core.hooksPath .githooks
echo "Hooks Git: core.hooksPath=.githooks"