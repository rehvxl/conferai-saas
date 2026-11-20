#!/usr/bin/env bash
# Verificação local alinhada ao .github/workflows/ci.yml
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"

RAPIDO=0
SEM_VISUAL=0
TUDO=0
SO_ETAPA=""
BASE_MUDANCAS="${VERIFICAR_BASE:-origin/onda-1}"

while [ $# -gt 0 ]; do
  case "$1" in
    --rapido) RAPIDO=1 ;;
    --sem-visual) SEM_VISUAL=1 ;;
    --tudo) TUDO=1 ;;
    --so)
      SO_ETAPA="${2:?informe a etapa}"
      shift
      ;;
    -h | --help)
      sed -n '2,20p' "$0"
      exit 0
      ;;
    *)
      echo "Flag desconhecida: $1" >&2
      exit 2
      ;;
  esac
  shift
done

RESUMO_LOG=$(mktemp)
FALHOU=0
SUBIU_COMPOSE=0
PIDS_ETAPA=()
LOCK_FILE="$RAIZ/.verificar.lock"
COMPOSE_OVERRIDE=""
VERIFICAR_PG_PORT="${VERIFICAR_PG_PORT:-5432}"
VERIFICAR_SMTP_PORT="${VERIFICAR_SMTP_PORT:-1025}"
VERIFICAR_MAILPIT_HTTP_PORT="${VERIFICAR_MAILPIT_HTTP_PORT:-8025}"
DOCKER_CONFIG_ANTIGO="${DOCKER_CONFIG:-}"
DOCKER_CONFIG_TMP=""

hash_do_caminho() {
  if command -v shasum >/dev/null 2>&1; then
    printf '%s' "$1" | shasum -a 256 | cut -c1-12
  else
    printf '%s' "$1" | openssl dgst -sha256 2>/dev/null | awk '{print substr($2,1,12)}'
  fi
}

COMPOSE_PROJECT_NAME="conferai-$(hash_do_caminho "$RAIZ")"
export COMPOSE_PROJECT_NAME

adquirir_lock() {
  if [ -f "$LOCK_FILE" ]; then
    local dono
    dono=$(cat "$LOCK_FILE" 2>/dev/null || true)
    if [ -n "$dono" ] && kill -0 "$dono" 2>/dev/null; then
      echo "pnpm verificar já está em execução neste worktree (PID $dono)." >&2
      echo "Outra instância não pode disputar Postgres/Mailpit nem o compose." >&2
      exit 2
    fi
    rm -f "$LOCK_FILE"
  fi
  echo $$ >"$LOCK_FILE"
}

liberar_lock() {
  if [ -f "$LOCK_FILE" ] && [ "$(cat "$LOCK_FILE" 2>/dev/null)" = "$$" ]; then
    rm -f "$LOCK_FILE"
  fi
}

adquirir_lock

registrar() {
  local etapa=$1 estado=$2 detalhe=${3:-—}
  printf '%s\t%s\t%s\n' "$etapa" "$estado" "$detalhe" >>"$RESUMO_LOG"
  if [ "$estado" = falhou ] || [ "$estado" = tempo-esgotado ]; then
    FALHOU=1
  fi
}

limite_segundos() {
  local etapa=$1
  local var="VERIFICAR_LIMITE_$(echo "$etapa" | tr 'a-z-' 'A-Z_')"
  eval "local custom=\${$var:-}"
  if [ -n "$custom" ]; then
    echo "$custom"
    return
  fi
  case "$etapa" in
    install) echo 600 ;;
    tipos | lint) echo 300 ;;
    hooks) echo 60 ;;
    test) echo 600 ;;
    e2e) echo 900 ;;
    catalogo | prototipos) echo 900 ;;
    catalogo-visual | prototipos-visual) echo 1800 ;;
    motor-oraculo) echo 3600 ;;
    motor-diferencial) echo 600 ;;
    app) echo 900 ;;
    oraculo-jar) echo 1200 ;;
    playwright-install | prototipos-build) echo 600 ;;
    compose-up) echo "${VERIFICAR_LIMITE_COMPOSE_UP:-180}" ;;
    *) echo "${VERIFICAR_LIMITE_PADRAO:-600}" ;;
  esac
}

porta_ocupada() {
  nc -z 127.0.0.1 "$1" 2>/dev/null
}

exportar_urls_e2e() {
  export DATABASE_URL="postgres://conferai:conferai@127.0.0.1:${VERIFICAR_PG_PORT}/conferai"
  export SMTP_URL="smtp://127.0.0.1:${VERIFICAR_SMTP_PORT}"
  export MAILPIT_URL="http://127.0.0.1:${VERIFICAR_MAILPIT_HTTP_PORT}"
}

infra_acesso_pronta() {
  local pg=$1 smtp=$2
  if command -v pg_isready >/dev/null 2>&1; then
    pg_isready -h 127.0.0.1 -p "$pg" -U conferai -q 2>/dev/null || return 1
  elif ! porta_ocupada "$pg"; then
    return 1
  fi
  porta_ocupada "$smtp"
}

escrever_compose_override_se_preciso() {
  if [ "$VERIFICAR_PG_PORT" = 5432 ] && [ "$VERIFICAR_SMTP_PORT" = 1025 ] && [ "$VERIFICAR_MAILPIT_HTTP_PORT" = 8025 ]; then
    COMPOSE_OVERRIDE=""
    return 0
  fi
  COMPOSE_OVERRIDE=$(mktemp)
  cat >"$COMPOSE_OVERRIDE" <<EOF
services:
  postgres:
    ports: ["${VERIFICAR_PG_PORT}:5432"]
  mailpit:
    ports:
      - "${VERIFICAR_SMTP_PORT}:1025"
      - "${VERIFICAR_MAILPIT_HTTP_PORT}:8025"
EOF
}

preparar_portas_compose() {
  if infra_acesso_pronta "$VERIFICAR_PG_PORT" "$VERIFICAR_SMTP_PORT"; then
    exportar_urls_e2e
    return 0
  fi
  if porta_ocupada "$VERIFICAR_PG_PORT" || porta_ocupada "$VERIFICAR_SMTP_PORT" || porta_ocupada "$VERIFICAR_MAILPIT_HTTP_PORT"; then
    if [ "$VERIFICAR_PG_PORT" = 5432 ] && [ "$VERIFICAR_SMTP_PORT" = 1025 ] && [ "$VERIFICAR_MAILPIT_HTTP_PORT" = 8025 ]; then
      if porta_ocupada 55432 && porta_ocupada 51025 && porta_ocupada 58025; then
        echo "Portas 5432/1025/8025 ocupadas e alternativas 55432/51025/58025 também." >&2
        echo "Libere o compose de outro agente ou defina VERIFICAR_PG_PORT, VERIFICAR_SMTP_PORT, VERIFICAR_MAILPIT_HTTP_PORT." >&2
        return 1
      fi
      VERIFICAR_PG_PORT=55432
      VERIFICAR_SMTP_PORT=51025
      VERIFICAR_MAILPIT_HTTP_PORT=58025
      echo "Portas padrão ocupadas; usando alternativas ${VERIFICAR_PG_PORT}/${VERIFICAR_SMTP_PORT}/${VERIFICAR_MAILPIT_HTTP_PORT}." >&2
    else
      echo "Portas do compose (${VERIFICAR_PG_PORT}/${VERIFICAR_SMTP_PORT}/${VERIFICAR_MAILPIT_HTTP_PORT}) ocupadas." >&2
      return 1
    fi
  fi
  escrever_compose_override_se_preciso
  exportar_urls_e2e
  return 0
}

matar_somente() {
  local pid=$1
  local filho
  for filho in $(pgrep -P "$pid" 2>/dev/null || true); do
    matar_somente "$filho"
  done
  kill -TERM "$pid" 2>/dev/null || true
  sleep 1
  kill -KILL "$pid" 2>/dev/null || true
}

portas_playwright() {
  {
    grep -Eo '\b6[0-9]{4}\b' "$RAIZ/apps/web/testes/e2e-portas.ts" || true
    printf '%s\n' 61000 61001 61002
  } | sort -un
}

aguardar_portas_livres() {
  local max=${VERIFICAR_ESPERA_PORTA:-600}
  local elapsed=0
  local ocupadas
  while [ "$elapsed" -lt "$max" ]; do
    ocupadas=""
    local porta
    for porta in $(portas_playwright); do
      if nc -z 127.0.0.1 "$porta" 2>/dev/null; then
        ocupadas="${ocupadas:+"$ocupadas "}$porta"
      fi
    done
    if [ -z "$ocupadas" ]; then
      return 0
    fi
    echo "Portas ocupadas (aguardando até ${max}s, sem derrubar processos alheios): ${ocupadas}" >&2
    sleep 3
    elapsed=$((elapsed + 3))
  done
  echo "Portas ainda ocupadas após ${max}s: ${ocupadas}" >&2
  return 1
}

status_de() {
  local etapa=$1 campo=$2
  local linha
  linha=$(grep "^${etapa}	" "$RESUMO_LOG" 2>/dev/null | tail -1 || true)
  [ -z "$linha" ] && return 1
  if [ "$campo" = estado ]; then
    printf '%s\n' "$linha" | cut -f2
  else
    printf '%s\n' "$linha" | cut -f3
  fi
}

marcar_pulada() {
  registrar "$1" pulada "—"
}

contar_testes() {
  local saida=$1
  local n
  n=$(grep -Eo '[0-9]+ passed' <<<"$saida" | tail -1 | grep -Eo '^[0-9]+' || true)
  if [ -n "$n" ]; then
    echo "$n testes"
  elif grep -q 'Tests.*passed' <<<"$saida"; then
    grep -Eo 'Tests +[0-9]+ passed' <<<"$saida" | tail -1 | sed 's/Tests /tests: /'
  else
    echo "—"
  fi
}

rodar_etapa() {
  local etapa=$1
  shift
  local log saida codigo detalhe limite flag_timeout
  log=$(mktemp)
  flag_timeout=$(mktemp)
  limite=$(limite_segundos "$etapa")
  set +e
  "$@" > >(tee "$log") 2>&1 &
  local pid=$!
  PIDS_ETAPA+=("$pid")
  (
    sleep "$limite"
    if kill -0 "$pid" 2>/dev/null; then
      echo 1 >"$flag_timeout"
      echo "Tempo esgotado (${limite}s) na etapa $etapa" >&2
      matar_somente "$pid"
    fi
  ) &
  local guarda=$!
  wait "$pid" 2>/dev/null
  codigo=$?
  kill "$guarda" 2>/dev/null || true
  wait "$guarda" 2>/dev/null || true
  set -e
  saida=$(cat "$log")
  rm -f "$log"
  if [ -s "$flag_timeout" ]; then
    rm -f "$flag_timeout"
    registrar "$etapa" tempo-esgotado "limite ${limite}s"
    return 124
  fi
  rm -f "$flag_timeout"
  detalhe=$(contar_testes "$saida")
  if [ "$codigo" -eq 0 ]; then
    registrar "$etapa" passou "$detalhe"
    return 0
  fi
  [ -z "$detalhe" ] && detalhe="código $codigo"
  registrar "$etapa" falhou "$detalhe"
  return "$codigo"
}

deve_rodar() {
  local etapa=$1
  if [ -n "$SO_ETAPA" ]; then
    [ "$SO_ETAPA" = "$etapa" ]
    return
  fi
  if [ "$RAPIDO" -eq 1 ]; then
    case "$etapa" in
      install | tipos | lint | hooks | test) return 0 ;;
      *) return 1 ;;
    esac
  fi
  return 0
}

docker_config_temporario() {
  DOCKER_CONFIG_TMP=$(mktemp -d)
  echo '{}' >"$DOCKER_CONFIG_TMP/config.json"
  export DOCKER_CONFIG="$DOCKER_CONFIG_TMP"
}

docker_config_restaurar() {
  if [ -n "$DOCKER_CONFIG_TMP" ]; then
    rm -rf "$DOCKER_CONFIG_TMP"
    DOCKER_CONFIG_TMP=""
  fi
  if [ -n "$DOCKER_CONFIG_ANTIGO" ]; then
    export DOCKER_CONFIG="$DOCKER_CONFIG_ANTIGO"
  else
    unset DOCKER_CONFIG
  fi
}

postgres_pronto() {
  docker compose -f compose.yaml ${COMPOSE_OVERRIDE:+-f "$COMPOSE_OVERRIDE"} exec -T postgres pg_isready -U conferai -q 2>/dev/null
}

pull_imagens_compose() {
  docker_config_temporario
  docker compose -f compose.yaml ${COMPOSE_OVERRIDE:+-f "$COMPOSE_OVERRIDE"} pull postgres mailpit 2>&1 || true
  docker_config_restaurar
}

subir_infra_e2e() {
  if ! preparar_portas_compose; then
    return 1
  fi
  if infra_acesso_pronta "$VERIFICAR_PG_PORT" "$VERIFICAR_SMTP_PORT"; then
    exportar_urls_e2e
    return 0
  fi
  pull_imagens_compose
  local extra=""
  [ -n "$COMPOSE_OVERRIDE" ] && extra="-f $COMPOSE_OVERRIDE"
  if rodar_etapa compose-up bash -c "docker compose -f compose.yaml $extra up -d --wait --pull never"; then
    SUBIU_COMPOSE=1
  else
    return 1
  fi
  postgres_pronto || {
    echo "Postgres do compose não ficou pronto após compose-up." >&2
    return 1
  }
  exportar_urls_e2e
}

derrubar_infra_e2e() {
  if [ "$SUBIU_COMPOSE" -eq 1 ]; then
    docker compose -f compose.yaml ${COMPOSE_OVERRIDE:+-f "$COMPOSE_OVERRIDE"} down -v 2>/dev/null || true
  fi
}

limpar() {
  derrubar_infra_e2e
  rm -f "$RESUMO_LOG"
  [ -n "$COMPOSE_OVERRIDE" ] && rm -f "$COMPOSE_OVERRIDE"
  liberar_lock
}
trap limpar EXIT INT TERM

precisa_install() {
  [ ! -d node_modules ] || [ pnpm-lock.yaml -nt node_modules ]
}

mudou_caminho() {
  local caminho=$1
  git fetch origin onda-1 2>/dev/null || true
  if ! git rev-parse --verify "$BASE_MUDANCAS" >/dev/null 2>&1; then
    # Sem base remota: trata como mudou se --tudo; senão pula etapas condicionais.
    [ "$TUDO" -eq 1 ]
    return
  fi
  ! git diff --quiet "$BASE_MUDANCAS" HEAD -- "$caminho"
}

java_25_ok() {
  local major
  major=$(java -version 2>&1 | sed -n 's/.*version "\([0-9]*\).*/\1/p' | head -1 || true)
  [ "${major:-0}" -eq 25 ]
}

garantir_oraculo_e2e() {
  local banco="$RAIZ/packages/motor/.oraculo/rtc/calculadora/db/calculadora-pro.db"
  if [ -f "$banco" ]; then
    return 0
  fi
  if java_25_ok || command -v docker >/dev/null 2>&1; then
    rodar_etapa oraculo-jar bash -c "cd packages/motor && bash oraculo/construir-jar.sh"
  else
    registrar oraculo-jar falhou "precisa Java 25 ou Docker para oraculo/construir-jar.sh"
    return 1
  fi
}

# --- etapas ---

if deve_rodar install && precisa_install; then
  rodar_etapa install pnpm install --frozen-lockfile
elif deve_rodar install; then
  marcar_pulada install
fi

if deve_rodar tipos; then
  rodar_etapa tipos pnpm tipos || true
else
  marcar_pulada tipos
fi

if deve_rodar lint; then
  rodar_etapa lint pnpm lint || true
else
  marcar_pulada lint
fi

if deve_rodar hooks; then
  set +e
  node --test scripts/commit-msg.test.mjs >/tmp/verificar-hooks.log 2>&1
  hooks_ok=$?
  set -e
  if [ "$hooks_ok" -ne 0 ]; then
    registrar hooks falhou "ver scripts/commit-msg.test.mjs"
    FALHOU=1
  else
    registrar hooks passou "3 testes"
  fi
else
  marcar_pulada hooks
fi

if deve_rodar test; then
  # A suíte da API (simulacao.test.ts) lê o banco do oráculo; num worktree novo ele ainda não existe.
  garantir_oraculo_e2e || true
  rodar_etapa test pnpm test || true
else
  marcar_pulada test
fi

if { deve_rodar motor-oraculo || deve_rodar motor-diferencial; } && { [ "$TUDO" -eq 1 ] || mudou_caminho packages/motor; }; then
  if java_25_ok || command -v docker >/dev/null 2>&1; then
    if deve_rodar motor-oraculo; then
      rodar_etapa motor-oraculo bash -c "pnpm --filter @conferai/motor oraculo" || true
    else
      marcar_pulada motor-oraculo
    fi
    if deve_rodar motor-diferencial; then
      rodar_etapa motor-diferencial bash -c "pnpm --filter @conferai/motor test:diferencial" || true
    else
      marcar_pulada motor-diferencial
    fi
  else
    if deve_rodar motor-oraculo; then
      registrar motor-oraculo falhou "Java 25 ou Docker necessário"
    else
      marcar_pulada motor-oraculo
    fi
    if deve_rodar motor-diferencial; then
      registrar motor-diferencial falhou "Java 25 ou Docker necessário"
    else
      marcar_pulada motor-diferencial
    fi
    FALHOU=1
  fi
elif deve_rodar motor-oraculo || deve_rodar motor-diferencial; then
  marcar_pulada motor-oraculo
  marcar_pulada motor-diferencial
else
  marcar_pulada motor-oraculo
  marcar_pulada motor-diferencial
fi

if deve_rodar prototipos-build; then
  rodar_etapa prototipos-build bash -c "pnpm --filter @conferai/web exec next build" || true
else
  marcar_pulada prototipos-build
fi

if deve_rodar playwright-install; then
  rodar_etapa playwright-install bash -c "pnpm --filter @conferai/web exec playwright install --with-deps chromium" || true
else
  marcar_pulada playwright-install
fi

if deve_rodar catalogo; then
  if aguardar_portas_livres; then
    rodar_etapa catalogo bash -c "pnpm --filter @conferai/web catalogo:testar" || true
  else
    registrar catalogo falhou "portas ocupadas (e2e-portas.ts)"
  fi
else
  marcar_pulada catalogo
fi

if deve_rodar prototipos; then
  if aguardar_portas_livres; then
    rodar_etapa prototipos bash -c "pnpm --filter @conferai/web prototipos:testar" || true
  else
    registrar prototipos falhou "portas ocupadas (e2e-portas.ts)"
  fi
else
  marcar_pulada prototipos
fi

if deve_rodar e2e; then
  if ! aguardar_portas_livres; then
    registrar e2e falhou "portas ocupadas (e2e-portas.ts)"
  elif subir_infra_e2e; then
    garantir_oraculo_e2e || true
    exportar_urls_e2e
    PORTAS_E2E_LISTA=$(portas_playwright | tr '\n' ' ')
    rodar_etapa e2e env PORTAS_E2E_LISTA="$PORTAS_E2E_LISTA" bash -c '
    set -euo pipefail
    aguardar_portas_e2e() {
      local max=${VERIFICAR_ESPERA_PORTA:-600} elapsed=0 ocupadas p
      for p in $PORTAS_E2E_LISTA; do
        [ -z "$p" ] && continue
        if nc -z 127.0.0.1 "$p" 2>/dev/null; then
          ocupadas="${ocupadas:+"$ocupadas "}$p"
        fi
      done
      while [ "$elapsed" -lt "$max" ]; do
        ocupadas=""
        for p in $PORTAS_E2E_LISTA; do
          [ -z "$p" ] && continue
          nc -z 127.0.0.1 "$p" 2>/dev/null && ocupadas="${ocupadas:+"$ocupadas "}$p"
        done
        [ -z "$ocupadas" ] && return 0
        echo "Aguardando portas do e2e (${elapsed}s/${max}s): ${ocupadas}" >&2
        sleep 3
        elapsed=$((elapsed + 3))
      done
      echo "Portas do e2e ainda ocupadas: ${ocupadas}" >&2
      return 1
    }
    cd apps/web
    falhou=0
    for config in playwright.*.config.ts; do
      [ "$config" = playwright.prototipos.config.ts ] && continue
      aguardar_portas_e2e || { falhou=1; break; }
      echo "=== e2e $config ==="
      pnpm exec next build && pnpm exec playwright test -c "$config" || falhou=1
    done
    exit $falhou
  ' || true
  else
    registrar e2e falhou "Postgres/Mailpit (veja compose.yaml)"
  fi
else
  marcar_pulada e2e
fi

if deve_rodar app && { [ "$TUDO" -eq 1 ] || mudou_caminho apps/app; }; then
  rodar_etapa app bash -c "pnpm --filter @conferai/app exec playwright install --with-deps chromium && pnpm --filter @conferai/app verificar" || true
elif deve_rodar app; then
  marcar_pulada app
else
  marcar_pulada app
fi

if deve_rodar catalogo-visual && [ "$SEM_VISUAL" -eq 0 ]; then
  rodar_etapa catalogo-visual bash -c "pnpm --filter @conferai/web catalogo:visual" || true
elif deve_rodar catalogo-visual; then
  marcar_pulada catalogo-visual
else
  marcar_pulada catalogo-visual
fi

if deve_rodar prototipos-visual && [ "$SEM_VISUAL" -eq 0 ]; then
  rodar_etapa prototipos-visual bash -c "pnpm --filter @conferai/web prototipos:visual" || true
elif deve_rodar prototipos-visual; then
  marcar_pulada prototipos-visual
else
  marcar_pulada prototipos-visual
fi

# --- tabela ---
ORDEM=(
  install tipos lint hooks test motor-oraculo motor-diferencial prototipos-build playwright-install
  catalogo prototipos compose-up e2e app catalogo-visual prototipos-visual oraculo-jar
)

printf '\n%-22s %-10s %s\n' "Etapa" "Estado" "Detalhe"
printf '%.0s-' {1..60}
printf '\n'
for etapa in "${ORDEM[@]}"; do
  estado=$(status_de "$etapa" estado) || continue
  detalhe=$(status_de "$etapa" detalhe)
  printf '%-22s %-10s %s\n' "$etapa" "$estado" "${detalhe:-—}"
done
printf '\n'

exit "$FALHOU"