#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01–F06 disponíveis: identidade, eventos, compra, API, check-in e cancelamento integrado. F07 pendente; consulte README.md.'
docker compose port web 3000
