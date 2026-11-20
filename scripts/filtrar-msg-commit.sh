#!/usr/bin/env bash
# Remove trailers de coautoria e linhas de atribuição a IA/ferramenta da mensagem de commit.
set -euo pipefail

arquivo=${1:?informe o arquivo da mensagem}
tmp=$(mktemp)
while IFS= read -r linha || [ -n "$linha" ]; do
  if [[ "$linha" =~ ^[Cc]o-[Aa]uthored-[Bb]y: ]]; then
    continue
  fi
  if [[ "$linha" =~ ^[[:space:]]*([Gg]enerated|[Cc]reated)\ with ]]; then
    continue
  fi
  if [[ "$linha" =~ ^[[:space:]]*🤖 ]]; then
    continue
  fi
  printf '%s\n' "$linha"
done <"$arquivo" >"$tmp"
mv "$tmp" "$arquivo"