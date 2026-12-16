#!/usr/bin/env bash
# Build de PRODUÇÃO (mesmas otimizações do deploy) apontando para o Supabase
# local, para medir layout shift sem o bundle de desenvolvimento.
# Troca environment.prod.ts pelo local só durante o build e restaura sempre.
#
#   tests/layout-shift/build-local.sh /tmp/shift-dist/<rotulo>
#   PORT=4322 node /tmp/shift-dist/<rotulo>/server/server.mjs
set -euo pipefail
cd "$(dirname "$0")/../.."
saida="${1:?informe a pasta de saída}"
env_prod=src/environments/environment.prod.ts
backup="$(mktemp)"
cp "$env_prod" "$backup"
trap 'cp "$backup" "$env_prod"; rm -f "$backup"' EXIT
cp src/environments/environment.local.ts "$env_prod"
npx ng build -c production --output-path "$saida"
