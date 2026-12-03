#!/usr/bin/env bash
set -euo pipefail
evidence='/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/desafio-08-catraca/docs/features/F06/reports/evidence-20261203T141149-f02c0c8'
{
 date --iso-8601=seconds
 uname -sr
 docker version --format 'Docker client={{.Client.Version}} server={{.Server.Version}}'
 docker compose version
 for project in catraca08-acceptance-f06-7720 catraca08-evaluator-f06-20261203t141149; do
  printf 'project=%s remaining_containers=' "$project"
  docker ps -aq --filter "label=com.docker.compose.project=$project" | wc -l
  printf 'project=%s remaining_networks=' "$project"
  docker network ls -q --filter "label=com.docker.compose.project=$project" | wc -l
  printf 'project=%s remaining_volumes=' "$project"
  docker volume ls -q --filter "label=com.docker.compose.project=$project" | wc -l
 done
} > "$evidence/environment-cleanup.txt"
