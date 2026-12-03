#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-}"
case "$mode" in
  --planning|--implemented|'') ;;
  *) echo 'Uso: bash scripts/gates.sh [--planning|--implemented]' >&2; exit 2 ;;
esac
docker compose config --quiet
docker compose run --build --rm --no-deps web node scripts/check-planning.mjs
if [[ "$mode" == --planning ]]; then exit 0; fi
bash scripts/acceptance.sh all
bash scripts/final-flow.sh
if [[ "$mode" == --implemented ]]; then exit 0; fi
echo 'GATE DE ENTREGA BLOQUEADO: PRs reais mergeados e validação da main final ainda pendentes.' >&2
exit 2
