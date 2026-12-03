# F06 — Cancelamento integrado: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F02, F03, F04, F05.
Provê: Estado terminal do evento e ingressos, propagado para disponibilidade, gateway e check-in.
Wave: W5. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Cancelar em uma transação sob lock de events, marcando confirmed -> refunded e pending -> cancelled e terminalizando jobs pendentes. Atualização imediata satisfaz o máximo de 10s para o volume do desafio, sem fila extra. Jobs já em execução devem revalidar estado depois de adquirir o lock: não podem ressuscitar ingresso. Preservar checked_in_at como histórico, mas métricas só contam confirmed. Operação repetida é inócua, jamais republica.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC06-01, AC06-02, AC06-03.
Cross-feature sob responsabilidade: CF09, CF10, CF11, CF12.
