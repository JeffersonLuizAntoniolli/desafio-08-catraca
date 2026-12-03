#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01/F02 disponíveis: identidade, eventos e vitrine. Compras e demais funcionalidades pendentes; consulte README.md.'
docker compose port web 3000
