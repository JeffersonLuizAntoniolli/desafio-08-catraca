# F05 — Check-in: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F01, F02, F03.
Provê: checked_in_at/checkedIn e operação atômica de check-in na URL de gestão.
Wave: W4. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Transação bloqueia evento e depois ingresso; autorização antes de carregar dados privados. A sequência de R10 é fixa: código/evento, cancelamento, confirmação, uso anterior, sucesso. Modelo inclui checked_in_at desde F03 para não disputar migrations com F04. Finalização de comportamento com evento cancelado será coberta por F06 e pelo fluxo final; F05 testa o estado usando fixture no contrato, sem implementar cancelamento.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC05-01, AC05-02, AC05-03.
Cross-feature sob responsabilidade: CF06, CF07, CF08.
