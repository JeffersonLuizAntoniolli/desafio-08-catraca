#!/usr/bin/env bash
set -uo pipefail
cd '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/desafio-08-catraca-eval-f06'
evidence='/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/desafio-08-catraca/docs/features/F06/reports/evidence-20261203T141149-f02c0c8'
bash scripts/acceptance.sh all > "$evidence/regression.log" 2>&1
result=$?
printf 'regression_exit=%s\n' "$result" | tee "$evidence/regression-exit.txt"
exit "$result"
