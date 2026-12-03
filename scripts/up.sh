#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01 pronta: cadastro, login/logout e seed local. Demais funcionalidades pendentes; consulte README.md.'
docker compose port web 3000
