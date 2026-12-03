#!/usr/bin/env bash
set -u
cd '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/catraca-main-audit-20261203T145846'
export COMPOSE_PROJECT_NAME=catraca08-independent-20261203t145846
out='/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/catraca-audit-evidence-20261203T145846'
date --iso-8601=seconds > "$out/gates.started.txt"
git rev-parse HEAD > "$out/clone-head.txt"
git remote -v > "$out/clone-remote.txt"
git status --porcelain > "$out/clone-status.before.txt"
bash scripts/gates.sh > "$out/gates.log" 2>&1
result=$?
printf '%s\n' "$result" > "$out/gates.exit.txt"
git status --porcelain > "$out/clone-status.after.txt"
date --iso-8601=seconds > "$out/gates.finished.txt"
docker compose down --volumes --remove-orphans > "$out/gates-cleanup.log" 2>&1
exit "$result"