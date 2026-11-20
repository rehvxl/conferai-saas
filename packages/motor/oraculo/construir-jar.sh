#!/usr/bin/env bash
# Baixa o commit fixado da calculadora oficial, gera o banco SQLite com o Flyway e empacota o JAR.
# Usa o Java local da versão exata exigida (RTC_JAVA); sem ele, cai para Docker (eclipse-temurin). Saída em .oraculo/.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source oraculo/versao.env

DIR=.oraculo
RTC=$DIR/rtc
M2=${RTC_M2:-$PWD/$DIR/m2}

if [ -f "$DIR/api-regime-geral.jar" ] && [ "$(cat "$DIR/commit-construido" 2>/dev/null || true)" = "$RTC_COMMIT" ]; then
  echo "JAR do commit $RTC_COMMIT já construído em $DIR/"
  exit 0
fi

rm -rf "$RTC" "$DIR/api-regime-geral.jar"
mkdir -p "$RTC" "$M2"
git -C "$RTC" init -q
git -C "$RTC" fetch --depth 1 -q "$RTC_REPO" "$RTC_COMMIT"
git -C "$RTC" checkout -q FETCH_HEAD
test "$(git -C "$RTC" rev-parse HEAD)" = "$RTC_COMMIT"
# O README oficial não menciona: o Flyway não cria a pasta do banco.
mkdir -p "$RTC/calculadora/db"

PASSOS='./mvnw -q --batch-mode --errors -Dmaven.repo.local="$M2" flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf && ./mvnw -q --batch-mode --errors -Dmaven.repo.local="$M2" clean package -DskipTests'

# O Lombok do commit fixado só compila no Java da versão exata (RTC_JAVA); RTC_JAVA_HOME força outro JDK.
if [ -n "${RTC_JAVA_HOME:-}" ]; then
  export JAVA_HOME=$RTC_JAVA_HOME PATH="$RTC_JAVA_HOME/bin:$PATH"
fi
java_major=$(java -version 2>&1 | sed -n 's/.*version "\([0-9]*\).*/\1/p' | head -1 || true)
if [ "${java_major:-0}" -eq "$RTC_JAVA" ]; then
  echo "Construindo com Java $java_major local"
  # Fixa o JAVA_HOME no Java que passou na checagem (um ~/.mavenrc pode apontar para outro).
  JAVA_HOME=$(java -XshowSettings:properties -version 2>&1 | sed -n 's/^ *java.home = //p')
  export JAVA_HOME
  (cd "$RTC" && M2="$M2" bash -c "$PASSOS")
else
  echo "Java $RTC_JAVA local não encontrado (use RTC_JAVA_HOME); construindo em container eclipse-temurin:$RTC_JAVA-jdk"
  docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp/home -e M2=/m2 \
    -v "$PWD/$RTC:/rtc" -v "$M2:/m2" -w /rtc eclipse-temurin:"$RTC_JAVA"-jdk bash -c "$PASSOS"
fi

cp "$RTC"/target/api-regime-geral.jar "$DIR/api-regime-geral.jar"
echo "$RTC_COMMIT" > "$DIR/commit-construido"
echo "JAR pronto: $DIR/api-regime-geral.jar"
