#!/usr/bin/env bash
# Baixa o commit fixado da calculadora do Simples Nacional e empacota o JAR com o banco do regime regular.
# O repositório do Simples não tem flyway/ nem plugin Flyway no pom (o README manda copiar a pasta do regime
# regular, mas o pom não executa a migração): o banco é o `calculadora-pro.db` que o Flyway do regime regular
# gera no commit fixado em ../versao.env, o mesmo do oráculo de CBS/IBS. Saída em .oraculo/simples/.
set -euo pipefail
cd "$(dirname "$0")/../.."
# shellcheck disable=SC1091
source oraculo/versao.env
# shellcheck disable=SC1091
source oraculo/simples/versao.env

DIR=.oraculo
SIMPLES=$DIR/simples
M2=${RTC_M2:-$PWD/$DIR/m2}
DB_REGULAR=$DIR/rtc/calculadora/db/calculadora-pro.db

# O banco só vale se foi gerado do commit do regime regular fixado em ../versao.env.
if [ ! -f "$DB_REGULAR" ] || [ "$(cat "$DIR/commit-construido" 2>/dev/null || true)" != "$RTC_COMMIT" ]; then
  echo "Banco do regime regular ausente ou de outro commit; construindo (oraculo/construir-jar.sh)"
  ./oraculo/construir-jar.sh
fi

if [ -f "$SIMPLES/api-simples-nacional.jar" ] \
  && [ "$(cat "$SIMPLES/commit-construido" 2>/dev/null || true)" = "$SIMPLES_COMMIT/$RTC_COMMIT" ]; then
  echo "JAR do Simples $SIMPLES_COMMIT (banco $RTC_COMMIT) já construído em $SIMPLES/"
  exit 0
fi

rm -rf "$SIMPLES"
mkdir -p "$SIMPLES/fonte" "$M2"
git -C "$SIMPLES/fonte" init -q
git -C "$SIMPLES/fonte" fetch --depth 1 -q "$SIMPLES_REPO" "$SIMPLES_COMMIT"
git -C "$SIMPLES/fonte" checkout -q FETCH_HEAD
test "$(git -C "$SIMPLES/fonte" rev-parse HEAD)" = "$SIMPLES_COMMIT"
# A aplicação abre ./calculadora/db/calculadora-pro.db (relativo à raiz do projeto) em modo somente leitura.
mkdir -p "$SIMPLES/fonte/calculadora/db"
cp "$DB_REGULAR" "$SIMPLES/fonte/calculadora/db/calculadora-pro.db"

PASSOS='./mvnw -q --batch-mode --errors -Dmaven.repo.local="$M2" clean package -DskipTests'

if [ -n "${RTC_JAVA_HOME:-}" ]; then
  export JAVA_HOME=$RTC_JAVA_HOME PATH="$RTC_JAVA_HOME/bin:$PATH"
fi
java_major=$(java -version 2>&1 | sed -n 's/.*version "\([0-9]*\).*/\1/p' | head -1 || true)
if [ "${java_major:-0}" -eq "$SIMPLES_JAVA" ]; then
  echo "Construindo o Simples com Java $java_major local"
  JAVA_HOME=$(java -XshowSettings:properties -version 2>&1 | sed -n 's/^ *java.home = //p')
  export JAVA_HOME
  (cd "$SIMPLES/fonte" && M2="$M2" bash -c "$PASSOS")
else
  echo "Java $SIMPLES_JAVA local não encontrado (use RTC_JAVA_HOME); construindo em container eclipse-temurin:$SIMPLES_JAVA-jdk"
  docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp/home -e M2=/m2 \
    -v "$PWD/$SIMPLES/fonte:/simples" -v "$M2:/m2" -w /simples eclipse-temurin:"$SIMPLES_JAVA"-jdk bash -c "$PASSOS"
fi

cp "$SIMPLES"/fonte/target/api-simples-nacional.jar "$SIMPLES/api-simples-nacional.jar"
echo "$SIMPLES_COMMIT/$RTC_COMMIT" > "$SIMPLES/commit-construido"
echo "JAR pronto: $SIMPLES/api-simples-nacional.jar"
