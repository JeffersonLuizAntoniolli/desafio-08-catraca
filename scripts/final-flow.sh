#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Somente stack exclusiva de validação. Nunca opera sobre catraca08 do usuário.
export COMPOSE_PROJECT_NAME="catraca08-final-f07-$$"
export POSTGRES_DB=catraca_test POSTGRES_USER=catraca POSTGRES_PASSWORD=catraca_final_only
export CATRACA_PORT=0
project="$COMPOSE_PROJECT_NAME"
if [[ -n "$(docker ps -aq --filter "label=com.docker.compose.project=$project")" || -n "$(docker volume ls -q --filter "label=com.docker.compose.project=$project")" ]]; then
  echo 'Nome da stack de validação já existe; não remover dados anteriores.' >&2; exit 1
fi
proof_dir=$(mktemp -d)
cleanup() {
  docker compose down --volumes --remove-orphans >/dev/null
  rm -f -- "$proof_dir/proof.json"
  rmdir -- "$proof_dir"
}
trap cleanup EXIT
bash scripts/up.sh
printf 'PASS passo 1 operacional: subida pelo README, seed e healthchecks; verificar clone/hash no relatório.\n'
docker compose exec -T web node tests/final-flow.mjs
docker compose exec -T web node tests/final-restart.mjs prepare
docker compose cp web:/tmp/catraca-final-proof.json "$proof_dir/proof.json"
printf 'Porta antes do down: '; docker compose port web 3000
bash scripts/down.sh
if [[ -n "$(docker ps -aq --filter "label=com.docker.compose.project=$project")" ]]; then
  echo 'Containers permaneceram após down' >&2; exit 1
fi
if docker compose port web 3000 >/dev/null 2>&1; then
  echo 'Publicação de porta permaneceu após down' >&2; exit 1
fi
printf 'PASS passo 17: nenhum container ou mapeamento de porta do projeto após down.\n'
bash scripts/up.sh
docker compose cp "$proof_dir/proof.json" web:/tmp/catraca-final-proof.json
# cp cria o arquivo como root; o processo de teste roda como node e o arquivo é 0600.
docker compose exec -T --user root web chown node:node /tmp/catraca-final-proof.json
docker compose exec -T web node tests/final-restart.mjs check
printf 'PASS fluxo funcional local completo; aprovação formal da main e PRs é verificação separada.\n'
