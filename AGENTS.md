# Catraca — entrada dos agentes

## Escopo autorizado agora

Somente etapas 1–3: infraestrutura local e planejamento. **Não implementar funcionalidades, publicar, criar remoto/PR nem enviar à plataforma nesta etapa.** Não commit/rastrear `.env`, credenciais reais ou números de cartão completos em logs. Valores públicos de demonstração podem constar na documentação.

## Comandos atuais (WSL/Linux/macOS, na raiz)

- `bash scripts/up.sh`: sobe somente PostgreSQL e health server de infraestrutura.
- `bash scripts/down.sh`: encerra apenas este projeto Compose, preservando volume.
- `bash scripts/gates.sh --planning`: confere documentos, grafo, contratos e sintaxe do scaffold.
- `bash scripts/gates.sh`: bloqueado com exit 2 até implementação/testes de produto. Não trocar por sucesso artificial.

## Regras para implementação futura, quando autorizada

Ler [PRD](docs/PRD.md), [waves](docs/waves.md), [arquitetura](docs/architecture.md), [API fixa](docs/api-contract.md) e [estado](project-state.json). Cada feature tem `docs/features/Fxx/{spec,plan,contract}.md`. Não alterar requisito fixo para acomodar resultado de teste.

Seguir ordem das waves; F04/F05 serão implementadas por dois agentes em paralelo, em branches/worktrees separadas, somente na etapa de implementação autorizada. Cada feature será avaliada por outro agente novo, de contexto vazio, conforme [protocolo](docs/evaluation-protocol.md). Nunca avaliar o próprio trabalho. Relatório commitado não é editado: correção gera relatório novo. Preservar histórico real dos PRs; não forjar paralelismo.

Atualizar estado sem marcar feature concluída antes de avaliação integralmente aprovada. Gates do produto devem rodar testes automatizados e o fluxo integrado. Documentação e saúde do banco não comprovam funcionalidades. Ao terminar, declarar o que foi executado e o que continua pendente.

## Mapa

- [README](README.md): comandos, endereços, seed planejada e decisões.
- [PRD](docs/PRD.md): R01–R13, critérios AC/CF, dependências.
- [Waves](docs/waves.md): sequência, paralelismo e PRs.
- [Fluxo avaliador](docs/evaluator-flow.md): 18 passos obrigatórios.
- [Estado](project-state.json): status e avaliações (null enquanto não existirem).
- [Validação do ambiente](docs/environment-validation.md): evidências das etapas 1–3.

Não alterar outros projetos, containers ou volumes. Down não apaga dados. Mudanças futuras precisam respeitar autorizações do usuário, que prevalecem sobre este arquivo.
