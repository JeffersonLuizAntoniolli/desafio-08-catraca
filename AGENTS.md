# Catraca — entrada dos agentes

## Escopo autorizado agora

Publicação autorizada em 03/12/2026: criar repositório público, publicar branches, criar/integrar PRs e validar a main final com avaliação independente. **Não enviar à Full Cycle.** O usuário autorizou Jefferson Luiz Antoniolli <jefferson@localhost> nos commits desta etapa de publicação; usar `git -c`, sem configurar autoria global/local persistente. Não rastrear `.env`, credenciais reais ou números de cartão completos em logs. Valores públicos de demonstração podem constar na documentação. Preservar o histórico original das branches F04/F05 e integrar os PRs via merge, sem squash ou rebase que descarte as evidências temporais. A evidência da wave anterior permanece em [W4](docs/w4-coordination.md).

## Comandos atuais (WSL/Linux/macOS, na raiz)

- `bash scripts/up.sh`: sobe PostgreSQL, web e worker de pagamento; aplica migrations F01/F02/F03 e seed idempotente de contas.
- `bash scripts/down.sh`: encerra apenas este projeto Compose, preservando volume.
- `bash scripts/gates.sh --planning`: confere documentos, grafo, contratos, estado e sintaxe.
- `bash scripts/acceptance.sh F01|F02|F03|F04|F05|F06|F07|W4|all`: testes HTTP/DB em stack descartável isolada; F01 inclui reinício, F03 inclui recuperação dos jobs, W4 integra API/check-in e F06 observa cancelamento até depois dos 45s da compra lenta.
- `bash scripts/gates.sh --implemented`: documentação, testes das funcionalidades e fluxo integrado local com down/up. AC07-04 aprovado na main publicada; consultar latestEvaluation e finalValidation no estado. Nova mudança funcional exige reavaliação afetada.
- `bash scripts/gates.sh`: executa regressão/fluxo e verifica clone limpo da main publicada, PRs mergeados e sobreposição original consultando o GitHub. Falhas/bloqueios não podem ser convertidos artificialmente em sucesso.

## Regras de avaliação e manutenção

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
