# Catraca — entrada dos agentes

## Escopo autorizado agora

W4/F04 e F05 autorizadas em 03/12/2026: implementar API de parceiros e check-in em paralelo, com regressão de F01–F03 e avaliações independentes. Parar antes de F06. **Não publicar, criar remoto/PR nem enviar à plataforma.** O usuário autorizou Jefferson Luiz Antoniolli <jefferson@localhost> nos commits locais desta W4; usar `git -c`, sem configurar autoria global/local persistente. Não rastrear `.env`, credenciais reais ou números de cartão completos em logs. Valores públicos de demonstração podem constar na documentação. A coordenação está em [W4](docs/w4-coordination.md); preservar main na base W3 até a publicação autorizada dos PRs.

## Comandos atuais (WSL/Linux/macOS, na raiz)

- `bash scripts/up.sh`: sobe PostgreSQL, web e worker de pagamento; aplica migrations F01/F02/F03 e seed idempotente de contas.
- `bash scripts/down.sh`: encerra apenas este projeto Compose, preservando volume.
- `bash scripts/gates.sh --planning`: confere documentos, grafo, contratos, estado e sintaxe.
- `bash scripts/acceptance.sh F01|F02|F03|F04|F05|W4|all`: testes HTTP/DB em stack descartável isolada; F01 inclui reinício, F03 inclui recuperação dos jobs e W4 verifica integração API/check-in nos dois canais.
- `bash scripts/gates.sh --implemented`: documentação e testes das funcionalidades implementadas.
- `bash scripts/gates.sh`: executa verificações atuais e bloqueia a entrega com exit 2 enquanto houver features/PRs pendentes. Não trocar por sucesso artificial.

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
