#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build --wait --wait-timeout 120
echo 'F01–F07 disponíveis localmente, incluindo painel. Consulte README.md para a avaliação e o estado de entrega.'
docker compose port web 3000
