#!/usr/bin/env bash
set -euo pipefail
docker compose -p catraca-eval-f07-gate-8225e27 -f '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/eval-f07-8225e27/compose.yaml' down --volumes --remove-orphans
docker compose -p catraca-eval-f07-gate-277fb23 -f '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/eval-f07-277fb23/compose.yaml' down --volumes --remove-orphans
printf '\nEvaluator containers remaining:\n'
docker ps -a --format '{{.Names}}' | grep -E 'catraca.*(eval-f07|acceptance-f07|final-f07)' || true
printf '\nEvaluator volumes remaining:\n'
docker volume ls --format '{{.Name}}' | grep -E 'catraca.*(eval-f07|acceptance-f07|final-f07)' || true
printf '\nEvaluator networks remaining:\n'
docker network ls --format '{{.Name}}' | grep -E 'catraca.*(eval-f07|acceptance-f07|final-f07)' || true