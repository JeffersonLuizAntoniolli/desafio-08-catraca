#!/usr/bin/env bash
set -uo pipefail
base='docs/features/F05/reports/20261203-independent-evidence-04b92b5'
start=$(date -Iseconds)
bash scripts/acceptance.sh all > "$base/acceptance-all.log" 2>&1
code=$?
printf 'start=%s\nend=%s\nexit=%s\n' "$start" "$(date -Iseconds)" "$code" > "$base/acceptance-all.exit.txt"
exit "$code"
