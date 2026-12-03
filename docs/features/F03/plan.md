# F03 — plano de implementação

Autorização W3 recebida em 02/12/2026; dependências F01/F02 aprovadas. Implementação e testes locais concluídos; [avaliação independente aprovada](reports/2026-12-02T225722-0300-97ae509.md) no commit 97ae509. Parar antes da W4, sem publicar ou enviar. Evidências em [validação](implementation-validation.md).

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f03` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: Não avançar à próxima wave antes das dependências e avaliações necessárias.
