#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'Infraestrutura pronta. Produto e seed ainda não implementados; consulte README.md.'
docker compose port web 3000
