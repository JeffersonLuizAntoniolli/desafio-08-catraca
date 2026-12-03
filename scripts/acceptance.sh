#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
feature="${1:-}"
case "$feature" in F01|F02|F03|F04|F05|F06|F07|W4|all) ;; *) echo 'Uso: bash scripts/acceptance.sh F01|F02|F03|F04|F05|F06|F07|W4|all' >&2; exit 2 ;; esac
# Stack exclusiva, sem portas publicadas ou volume persistente. Não toca no banco local.
project="catraca08-acceptance-f07-$$"
dc=(docker compose -p "$project" -f compose.test.yaml)
trap '"${dc[@]}" down --remove-orphans >/dev/null' EXIT
"${dc[@]}" up --build --wait --wait-timeout 120
if [[ "$feature" == F01 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f01.test.mjs
  "${dc[@]}" exec -T web node tests/f01-restart.mjs prepare
  "${dc[@]}" restart web
  "${dc[@]}" up --wait --wait-timeout 60 --no-build
  "${dc[@]}" exec -T web node tests/f01-restart.mjs check
fi
if [[ "$feature" == F02 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f02.test.mjs
fi
if [[ "$feature" == F03 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f03.test.mjs
  "${dc[@]}" stop worker
  "${dc[@]}" exec -T web node tests/f03-restart.mjs prepare
  "${dc[@]}" restart web
  "${dc[@]}" up --wait --wait-timeout 60 --no-build
  "${dc[@]}" exec -T web node tests/f03-restart.mjs check
fi
if [[ "$feature" == F04 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f04.test.mjs
fi
if [[ "$feature" == F05 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f05.test.mjs
fi
if [[ "$feature" == W4 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/w4.test.mjs
fi
if [[ "$feature" == F06 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f06.test.mjs
fi
if [[ "$feature" == F07 || "$feature" == all ]]; then
  "${dc[@]}" exec -T web node --test --test-reporter=tap tests/f07.test.mjs
fi
