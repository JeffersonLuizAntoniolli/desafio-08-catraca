#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01/F02/F03 disponíveis: identidade, eventos, vitrine, compra e pagamento simulado. F04–F07 pendentes; consulte README.md.'
docker compose port web 3000
