# F03 — Compra e pagamento simulado: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F01, F02.
Provê: Serviço único de compra para UI/API, ingressos e leitura, vagas ocupadas/disponíveis, jobs de pagamento persistidos.
Wave: W3. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
No PostgreSQL, transação bloqueia events com SELECT FOR UPDATE, verifica publicação/cancelamento, conta pending+confirmed e insere ticket+job antes do commit. Todos os escritores usam a ordem evento -> ingresso -> job. Worker consulta jobs com due_at; não mantém lock nem transação durante a espera. Resposta do gateway atualiza somente ticket pending com evento published sob o mesmo lock. F06 tornará cancelled/refunded terminais. Um processo worker separado no Compose será criado nesta feature; nenhum Redis necessário. Guardar somente final/tipo do cartão necessário à simulação, preço capturado na compra, canal e participante opcional. Poll de 100ms e atrasos alvo 3s/35s, verificando os limites reais do enunciado.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC03-01, AC03-02, AC03-03, AC03-04, AC03-05.
Cross-feature sob responsabilidade: CF02, CF03.
