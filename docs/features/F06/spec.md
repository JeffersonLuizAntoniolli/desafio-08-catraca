# F06 — Cancelamento integrado: especificação

Status: implementada e [aprovada por avaliação independente](reports/20261203T141504-0300-f02c0c8.md). [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md) · [Validação local](implementation-validation.md).

## Interfaces e dependências
Consome: F02, F03, F04, F05.
Provê: Estado terminal do evento e ingressos, propagado para disponibilidade, gateway e check-in.
Wave: W5. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Cancelar em uma transação sob lock de events, marcando confirmed -> refunded e pending -> cancelled e terminalizando jobs pendentes. Atualização imediata satisfaz o máximo de 10s para o volume do desafio, sem fila extra. Jobs já em execução revalidam estado depois de adquirir o lock: não podem ressuscitar ingresso. Preservar checked_in_at como histórico; métricas futuras só contam confirmed. Operação repetida é inócua, jamais republica.

Serviço `cancelEvent` em `src/services/cancellation.mjs`; ordem evento -> todos os ingressos -> jobs. Evento é selecionado com owner_id da sessão antes de qualquer leitura de ingressos. O formulário aparece somente para publicado na gestão; `POST /organizer/events/:id/cancel` exige CSRF e retorna 303 para a mesma gestão. Rascunho recebe 409 com mensagem explícita; evento ausente/alheio 404; visitante/participante 401/403 pela guarda existente. Repetição do dono em cancelled retorna 303 sem reescrever dados. Cancelado mostra zero vagas e não oferece edição, publicação, cancelamento ou check-in.

Não há nova migration, fila ou chamada de estorno real: o gateway do desafio é simulado. `payment_jobs.state=processed` encerra a simulação pendente na mesma transação do cancelamento. Declined e registros de jobs já processados permanecem intactos. Código, preço, vínculo e timestamp de check-in são preservados. API/UI existentes deixam de listar/vender pelo estado do evento; GET de ingresso expõe refunded/cancelled e o checkedIn histórico.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC06-01, AC06-02, AC06-03.
Cross-feature sob responsabilidade: CF09, CF10, CF11, CF12.
