#!/usr/bin/env bash
set -euo pipefail
cd '/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/catraca-main-audit-20261203T145846'
out='/mnt/c/Users/Jefferson/Documents/ChatGPT/Finalizar Graduacao/catraca-audit-evidence-20261203T145846'
dc=(docker compose -p catraca08-probe-20261203t145846 -f compose.test.yaml)
trap '"${dc[@]}" down --volumes --remove-orphans > "$out/probe-cleanup.log" 2>&1' EXIT
"${dc[@]}" up --build --wait --wait-timeout 120 > "$out/probe-setup.log" 2>&1
"${dc[@]}" cp "$out/independent-probe.mjs" web:/tmp/independent-probe.mjs
set +e
"${dc[@]}" exec -T web node /tmp/independent-probe.mjs > "$out/probe-http.jsonl" 2>&1
result=$?
printf '%s\n' "$result" > "$out/probe.exit.txt"
"${dc[@]}" exec -T db psql -U catraca -d catraca_test -c "SELECT e.name,t.channel,t.status,t.price_cents,t.checked_in_at IS NOT NULL AS checked_in FROM tickets t JOIN events e ON e.id=t.event_id ORDER BY e.name,t.price_cents,t.channel" > "$out/probe-sql.txt"
exit "$result"