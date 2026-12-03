#!/usr/bin/env bash
cd '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/eval-f07-277fb23' || exit 99
mkdir -p /tmp/eval-f07-277fb23
export COMPOSE_PROJECT_NAME=catraca-eval-f07-gate-277fb23
printf 'START=%s\n' "$(date -Iseconds)" > /tmp/eval-f07-277fb23/status.txt
bash scripts/gates.sh > /tmp/eval-f07-277fb23/gates.log 2>&1
result=$?
printf 'GATE_EXIT=%s\nEND=%s\n' "$result" "$(date -Iseconds)" >> /tmp/eval-f07-277fb23/status.txt
cat /tmp/eval-f07-277fb23/status.txt
exit "$result"