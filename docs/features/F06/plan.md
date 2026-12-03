# F06 — plano de implementação

Implementação W5/F06 autorizada em 03/12/2026, partindo da integração W4 `24ced0b9f6e264de48983865cbfd988d3a9b4380`, com F02/F03/F04/F05 aprovadas. Branch `feature/f06`; preservar main e branches/PRs futuros da W4. [Avaliação independente aprovada](reports/20261203T141504-0300-f02c0c8.md) sobre `f02c0c8dec5ddc12881962e8696e3dec0cdf929d`, com regressão completa. Trabalho parado antes de F07, sem publicar ou enviar.

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f06` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: Não avançar à próxima wave antes das dependências e avaliações necessárias.
