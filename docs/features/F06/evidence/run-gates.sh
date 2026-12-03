#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/../../../.."
output=docs/features/F06/evidence
date -u +%FT%TZ > "$output/gates-started-utc.txt"
bash scripts/gates.sh > "$output/gates.log" 2>&1
result=$?
printf '%s\n' "$result" > "$output/gates-exit.txt"
date -u +%FT%TZ > "$output/gates-ended-utc.txt"
tail -n 20 "$output/gates.log"
if [[ "$result" != 2 ]] || ! grep -Fq 'GATE DE ENTREGA BLOQUEADO: F07,' "$output/gates.log"; then
  printf 'Resultado inesperado do gate: %s\n' "$result" >&2
  exit 1
fi
printf 'PASS F06: testes executados e bloqueio restante preservado (exit 2).\n'
