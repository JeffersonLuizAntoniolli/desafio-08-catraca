#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01–F07 disponíveis localmente, incluindo painel. Entrega depende da avaliação, PRs e main final; consulte README.md.'
docker compose port web 3000
