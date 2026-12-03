# F02 — plano de implementação

W2/F02 autorizada; F01 aprovada e integrada localmente em 82559e1. Branch feature/f02. Parar antes de F03 e de qualquer publicação/envio.

Fechamento: código 720680967427b900d6e124d5d19df28168efb92a avaliado em cópia limpa por outro agente; quatro AC e CF01 PASS no [relatório](reports/20261202T223500-7206809.md). Integração somente local. Limitação visual da ferramenta registrada no relatório, com efeitos de negócio comprovados por HTTP/HTML/SQL.

1. Confirmar dependências aprovadas no arquivo de estado e ler spec/contrato; abrir branch `feature/f02` a partir da base integrada da wave.
2. Criar testes para cada item de [contract.md](contract.md), incluindo entrada inválida e integração indicada; confirmar que falham pela ausência da feature.
3. Implementar apenas as interfaces e regras descritas em [spec.md](spec.md), migrations necessárias e interface funcional. Seguir ordem de locks e contratos compartilhados.
4. Rodar testes próprios e regressão das dependências; registrar evidência e commit para avaliação. Atualizar status para `awaiting_evaluation`, sem marcar como entregue.
5. Um avaliador novo, sem contexto do implementador, executa o contrato no commit identificado. Salvar novo relatório segundo [protocolo](../../evaluation-protocol.md); corrigir reprovações e repetir sem editar relatórios anteriores.
6. Após aprovação, preparar integração conforme [waves](../../waves.md), verificar gates e atualizar estado com o relatório mais recente. Publicação/PRs somente quando autorizados.

Condições específicas: Não avançar à próxima wave antes das dependências e avaliações necessárias.
