#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
  --planning)
    docker compose config --quiet
    docker compose run --build --rm --no-deps web node scripts/check-planning.mjs
    ;;
  '')
    echo 'GATE DE ENTREGA BLOQUEADO: funcionalidades, seed e testes de aceite ainda não implementados.' >&2
    echo 'Use bash scripts/gates.sh --planning para validar somente as etapas 1–3.' >&2
    exit 2
    ;;
  *) echo 'Uso: bash scripts/gates.sh [--planning]' >&2; exit 2 ;;
esac
