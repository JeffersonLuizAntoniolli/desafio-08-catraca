#!/usr/bin/env bash
set -uo pipefail
base='docs/features/F05/reports/20261203-independent-evidence-04b92b5'
project='catraca08-f05-independent-20261203'
dc=(docker compose -p "$project" -f compose.test.yaml)
cleanup(){ "${dc[@]}" down --remove-orphans > "$base/cleanup.log" 2>&1; docker ps -a --filter "label=com.docker.compose.project=$project" --format '{{.Names}}' > "$base/remaining-containers.txt"; }
trap cleanup EXIT
start=$(date -Iseconds)
"${dc[@]}" up --build --wait --wait-timeout 120 > "$base/independent-stack.log" 2>&1
code=$?
if [[ "$code" -eq 0 ]]; then
  "${dc[@]}" exec -T web node --version > "$base/runtime.txt"
  "${dc[@]}" exec -T db psql -U catraca -d catraca_test -Atc 'select version()' >> "$base/runtime.txt"
  "${dc[@]}" exec -T web node "$base/independent-f05.mjs" > "$base/independent-f05.log" 2>&1
  code=$?
fi
printf 'start=%s\nend=%s\nexit=%s\n' "$start" "$(date -Iseconds)" "$code" > "$base/independent-f05.exit.txt"
exit "$code"
