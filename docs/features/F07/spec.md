# F07 — Painel e fechamento integrado: especificação

Status: implementado e validado localmente. AC07-01–03 e CF13–17 PASS na avaliação independente; AC07-04 aguarda a nova avaliação da main publicada após integração dos PRs. Não é aprovação integral da feature. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F02, F03, F04, F05, F06.
Provê: Painel derivado dos ingressos e prova integrada do fluxo do avaliador.
Wave: W6. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Consulta agregada sobre tickets do evento, sem contador de receita separado. Confirmados inclui checked-in; check-ins filtra confirmed AND checked_in_at IS NOT NULL; receita soma price_cents somente de confirmed; refunded conta estornados. Disponíveis = zero se cancelled, senão capacity - pending - confirmed. Rota protegida pelo proprietário. Interface apenas funcional, atualizada por reload. Evento e seis agregados são lidos em um único snapshot SQL, evitando mistura de estados durante cancelamento. Receita formatada com centavos inteiros/BigInt. Sem migration ou dependência nova.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC07-01, AC07-02, AC07-03, AC07-04.
Cross-feature sob responsabilidade: CF13, CF14, CF15, CF16, CF17.
