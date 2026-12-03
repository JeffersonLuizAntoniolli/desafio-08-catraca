#!/usr/bin/env bash
set -u
cd /tmp/catraca-eval-f03-97ae509
bash scripts/acceptance.sh all > /tmp/catraca-f03-evidence-97ae509/acceptance-all-recheck.log 2>&1
result=$?
printf '%s\n' "$result" > /tmp/catraca-f03-evidence-97ae509/acceptance-recheck-exit.txt
cat /tmp/catraca-f03-evidence-97ae509/acceptance-recheck-exit.txt
exit "$result"
