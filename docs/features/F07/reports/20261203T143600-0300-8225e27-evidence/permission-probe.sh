#!/usr/bin/env bash
set -u
printf '{"synthetic":true}' > /tmp/eval-f07-8225e27/proof-permission.json
chmod 600 /tmp/eval-f07-8225e27/proof-permission.json
docker create --name catraca-eval-f07-permission --entrypoint sleep catraca-eval-f07-8225e27-web 60
docker cp /tmp/eval-f07-8225e27/proof-permission.json catraca-eval-f07-permission:/tmp/proof-permission.json
docker start catraca-eval-f07-permission
docker exec catraca-eval-f07-permission id
docker exec catraca-eval-f07-permission stat -c '%U %G %a' /tmp/proof-permission.json
docker exec catraca-eval-f07-permission node -e "require('node:fs').readFileSync('/tmp/proof-permission.json')"
printf 'READ_EXIT=%s\n' "$?"
docker rm -f catraca-eval-f07-permission