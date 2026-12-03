# F05 — plano de implementação

Implementação local W4 autorizada em 03/12/2026; dependências F01/F02/F03 aprovadas na base `08145fa720091b279159dcfee21bd9dcff0e6bfa`. Publicação continua não autorizada. [Avaliação independente aprovada](reports/20261203T135037-0300-04b92b5.md) no commit `04b92b5aad3e7d524ba740c398b731789c6a91c7`; integração com F04 será verificada separadamente.

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f05` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: F04 e F05 precisam trabalhar simultaneamente em worktrees separadas, com pelo menos dois commits de progresso reais em cada branch e sobreposição temporal demonstrável.
