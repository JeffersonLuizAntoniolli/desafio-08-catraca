# F05 — Check-in: especificação

Status: implementada e [aprovada por avaliação independente](reports/20261203T135037-0300-04b92b5.md). [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F01, F02, F03.
Provê: checked_in_at/checkedIn e operação atômica de check-in na URL de gestão.
Wave: W4. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Transação bloqueia evento e depois ingresso; autorização antes de carregar dados privados. A sequência de R10 é fixa: código/evento, cancelamento, confirmação, uso anterior, sucesso. Modelo inclui checked_in_at desde F03 para não disputar migrations com F04. Finalização de comportamento com evento cancelado será coberta por F06 e pelo fluxo final; F05 testa o estado usando fixture no contrato, sem implementar cancelamento.

A gestão em `/organizer/events/:id` contém formulário com `_csrf` e `code`, enviado por POST para `/organizer/events/:id/check-in`. O resultado R10 retorna HTML 200 na gestão, em mensagem `role="status"`; sessão ausente retorna 401, papel/CSRF inválido 403 e evento ausente/alheio 404, sem dados do evento. Em evento cancelado, a gestão substitui o formulário pela mensagem de cancelamento; requisições diretas mantêm toda a ordem R10. O serviço só escreve `checked_in_at`, preservando status, preço e ocupação.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC05-01, AC05-02, AC05-03.
Cross-feature sob responsabilidade: CF06, CF07, CF08.
