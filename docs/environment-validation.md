# Validação das etapas 1–3

Status: PASS para infraestrutura e planejamento; produto NÃO implementado/aprovado.
Execução: 02/12/2026, aproximadamente 22:03–22:04, America/Sao_Paulo.

Esta evidência cobre somente ambiente e documentos. Não é relatório de avaliação independente de feature e não aprova o produto.

## Ambiente observado

- Windows com WSL 2 / Ubuntu; comandos do projeto executados no WSL.
- Docker Engine 29.10.1; Compose v5.8.1; Git 2.53.0 no WSL.
- Runtime do web: Node v24.23.0 no container, Express 5.1.0 e pg 8.16.3 com package-lock.json.
- Banco: PostgreSQL 17.12, imagem oficial postgres:17-alpine.
- Projeto Compose `catraca08`, porta web `127.0.0.1:3188`; PostgreSQL sem porta publicada.

## Verificações executadas

| Verificação | Resultado observado |
|---|---|
| `bash scripts/up.sh` | Build por `npm ci`, banco inicializado e ambos os containers healthy; saída 0. |
| `GET /health` no host | HTTP 200; `{"status":"ok","database":"ready","phase":"planning","productReady":false}`. O handler executa SELECT 1 no banco. |
| `GET /`, `/register`, `/api/partner/events` | Todos HTTP 404, `{"error":"not_implemented","phase":"planning"}`. |
| Consulta a pg_tables, schema public | Zero tabelas; nenhuma migration de domínio ou conta de produto criada. |
| `bash scripts/gates.sh --planning` | PASS em Node 24 no container: 7 features, 26 critérios AC, 13 regras, 17 dependências e 17 critérios CF; 126 links locais válidos. |
| `bash -n scripts/up.sh scripts/down.sh scripts/gates.sh` | Sintaxe válida, saída 0. |
| `bash scripts/gates.sh` | Saída 2 esperada, com aviso explícito de produto/seed/testes ainda ausentes. |
| `bash scripts/down.sh` | Saída 0; nenhum container catraca08 ativo e conexão TCP à porta 3188 recusada. |
| Nova execução de `bash scripts/up.sh` | Saída 0; banco reconheceu diretório existente, volume preservado e ambos saudáveis. |
| Instalação reproduzível no build Node 24 | npm ci instalou 82 dependências; auditoria de 83 pacotes reportou zero vulnerabilidades naquele momento. |
| Git local | main inicializada sem commits/remotos; `.env` ignorado e inexistente. |

## Ajustes feitos durante preparação

O primeiro pull pelo WSL falhou no auxiliar `desktop.exe`; as imagens oficiais foram baixadas pelo Docker CLI do Windows, no mesmo daemon. Nenhuma configuração de credenciais foi alterada. A resolução de pacotes em um container temporário ficou sem progresso e foi interrompida; o lockfile foi gerado pelo npm do WSL. Isso emitiu aviso porque o host usa Node 22; o build subsequente executou `npm ci` e a validação no runtime correto Node 24 com sucesso. O primeiro build sem lockfile falhou, foi corrigido e repetido com sucesso.

## Limites e estado final

Ambiente deixado ativo após a segunda subida. Não há seed, migrations de negócio, worker, telas, contratos HTTP implementados, testes de features, relatórios independentes, commits ou PRs. Nenhuma publicação ou submissão ocorreu. A validação de clone limpo com o produto/seed será realizada após a implementação; não foi antecipada nem marcada como aprovada aqui.
