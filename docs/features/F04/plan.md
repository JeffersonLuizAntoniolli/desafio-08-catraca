# F04 — plano de implementação

Implementação local autorizada em 03/12/2026, paralela a F05 em worktree separado. Wave W4; dependências F02/F03 aprovadas. [Avaliação independente aprovada](reports/20261203T135413-0300-d90bbcb.md) no commit `d90bbcbee0fb635d7693a7276f8ee7ba434a42b6`; a integração com F05 é verificada separadamente. Publicação continua não autorizada.

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f04` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: F04 e F05 precisam trabalhar simultaneamente em worktrees separadas, com pelo menos dois commits de progresso reais em cada branch e sobreposição temporal demonstrável.
