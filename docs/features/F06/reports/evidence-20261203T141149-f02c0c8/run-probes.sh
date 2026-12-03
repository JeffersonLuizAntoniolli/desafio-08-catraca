#!/usr/bin/env bash
set -uo pipefail
cd '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/desafio-08-catraca-eval-f06'
evidence='/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/desafio-08-catraca/docs/features/F06/reports/evidence-20261203T141149-f02c0c8'
project='catraca08-evaluator-f06-20261203t141149'
dc=(docker compose -p "$project" -f compose.test.yaml)
cleanup() { "${dc[@]}" down --remove-orphans >> "$evidence/probes-build.log" 2>&1; }
trap cleanup EXIT
"${dc[@]}" up --build --wait --wait-timeout 120 > "$evidence/probes-build.log" 2>&1 || exit 90
"${dc[@]}" exec -T web node scripts/check-planning.mjs > "$evidence/planning.log" 2>&1
planning=$?
printf 'planning_exit=%s\n' "$planning" > "$evidence/planning-exit.txt"
"${dc[@]}" cp "$evidence/independent-probes.mjs" web:/tmp/independent-probes.mjs >> "$evidence/probes-build.log" 2>&1 || exit 91
"${dc[@]}" exec -T web node /tmp/independent-probes.mjs > "$evidence/independent-probes.jsonl" 2>&1
result=$?
printf 'probes_exit=%s\n' "$result" | tee "$evidence/probes-exit.txt"
exit "$result"
