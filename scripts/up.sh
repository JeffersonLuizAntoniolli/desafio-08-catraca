#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01–F05 disponíveis: identidade, eventos, compra, API de parceiros e check-in. F06/F07 pendentes; consulte README.md.'
docker compose port web 3000
