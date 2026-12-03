#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${1:-}" != F01 ]]; then echo 'Uso: bash scripts/acceptance.sh F01' >&2; exit 2; fi
# Stack exclusiva, sem portas publicadas ou volume persistente. Não toca no banco local.
project="catraca08-f01-test-$$"
dc=(docker compose -p "$project" -f compose.test.yaml)
trap '"${dc[@]}" down --remove-orphans >/dev/null' EXIT
"${dc[@]}" up --build --wait --wait-timeout 120
"${dc[@]}" exec -T web node --test --test-reporter=tap tests/f01.test.mjs
"${dc[@]}" exec -T web node tests/f01-restart.mjs prepare
"${dc[@]}" restart web
"${dc[@]}" up --wait --wait-timeout 60 --no-build
"${dc[@]}" exec -T web node tests/f01-restart.mjs check
