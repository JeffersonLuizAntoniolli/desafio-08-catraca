# F03 — Compra e pagamento simulado: especificação

Status: implementado e aprovado por [avaliação independente](reports/2026-12-02T225722-0300-97ae509.md). [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md) · [Validação do implementador](implementation-validation.md).

## Interfaces e dependências
Consome: F01, F02.
Provê: Serviço único de compra para UI/API, ingressos e leitura, vagas ocupadas/disponíveis, jobs de pagamento persistidos.
Wave: W3. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
No PostgreSQL, transação bloqueia events com SELECT FOR UPDATE, verifica publicação/cancelamento, conta pending+confirmed e insere ticket+job antes do commit. Todos os escritores usam a ordem evento -> ingresso -> job. Worker consulta jobs com due_at; não mantém lock nem transação durante a espera. Resposta do gateway atualiza somente ticket pending com evento published sob o mesmo lock. F06 implementará as transições para cancelled/refunded; o worker já preserva esses estados. Processo worker separado no Compose, sem Redis. Persistir somente resultado/agenda da simulação, preço capturado na compra, canal e participante opcional; nem PAN nem final são necessários no banco. Poll de 100ms e atrasos alvo 3s/35s, com limites reais verificados nos testes.

UI POST `/events/:id/purchases` deriva identidade/canal da sessão e responde 303 para `/my-tickets/:id` sem esperar pagamento; GET nessa URL e `/my-tickets` filtram por participante autenticado. O serviço `purchaseTicket` retorna 202 com ticketId/code/ticketStatus para o futuro adaptador F04; nenhuma rota de parceiro está ativa. O parâmetro de formulário é `cardNumber`, string de exatamente 16 dígitos. A página não repete esse valor em erro e oferece atualização manual do status.

Worker só inicia após web saudável (migrations aplicadas), tem healthcheck interno na porta 3001 e recupera jobs vencidos do PostgreSQL ao reiniciar. Não há garantia dos prazos durante uma parada intencional do worker; os tempos obrigatórios são medidos no funcionamento normal. Vagas são derivadas dos ingressos, sem contador decrementado duas vezes.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC03-01, AC03-02, AC03-03, AC03-04, AC03-05.
Cross-feature sob responsabilidade: CF02, CF03.
