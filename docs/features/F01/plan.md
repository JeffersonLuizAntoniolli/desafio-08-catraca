# F01 — plano de implementação

Autorização de implementação recebida para W1/F01; dependência W0 preparada. Base local 62bfec5; branch feature/f01. Parar antes da F02.

Fechamento: implementação 5368403 avaliada em contexto novo; AC01-01/02/03 PASS. [Relatório](reports/20261202T222107-5368403.md). Etapas abaixo cumpridas para F01; integração somente local, sem PR/publicação nesta wave sequencial.

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f01` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: Não avançar à próxima wave antes das dependências e avaliações necessárias.
