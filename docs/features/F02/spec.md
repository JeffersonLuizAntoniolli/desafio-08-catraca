# F02 — Eventos e vitrine: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F01.
Provê: Evento com proprietário, estado e preço; listagem pública; URL de gestão; bloqueio transacional do evento.
Wave: W2. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Tabela events com owner_id e estado draft/published/cancelled. Datas em timestamptz; preço inteiro em centavos. Toda consulta privada filtra proprietário; responder sem dados do evento quando não autorizado. Mutações adquirem lock da linha do evento, inclusive ajuste de lotação, para compartilhar a regra de concorrência com F03. Estado cancelled é previsto no schema, sem implementar cancelamento nesta feature.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC02-01, AC02-02, AC02-03, AC02-04.
Cross-feature sob responsabilidade: CF01.
