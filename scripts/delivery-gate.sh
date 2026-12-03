#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(git branch --show-current)" != main || -n "$(git status --porcelain)" ]]; then
  echo 'GATE BLOQUEADO: executar em clone limpo da main publicada.' >&2; exit 2
fi
export CATRACA_GIT_HEAD=$(git rev-parse HEAD)
export CATRACA_GIT_HISTORY=$(git log --format='%H|%cI|%T|%P' HEAD)
docker compose run --rm --no-deps -e CATRACA_GIT_HEAD -e CATRACA_GIT_HISTORY web node scripts/check-delivery.mjs
