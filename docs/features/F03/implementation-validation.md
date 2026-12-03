# W3/F03 — validação do implementador

Data: 02/12/2026, America/Sao_Paulo. Esta nota registra testes locais; não substitui o relatório de avaliação independente.

## Escopo

Compra pela vitrine, ingressos próprios, preço histórico, reserva transacional, job persistido e worker de pagamento simulado. Sem implementar API de parceiros, check-in, cancelamento ou painel. Sem remoto, push ou envio à plataforma. Autoria dos commits autorizada apenas nesta etapa, via opções de comando do Git.

## Execução

1. Branch `feature/f03` a partir da main `534655a98317057aa406b67c709116d728975cdb`.
2. Criados oito testes F03 e executados em stack descartável contra a aplicação anterior: **0 PASS / 8 FAIL**, por ausência de compra/leitura/processamento. A stack foi removida ao final.
3. Implementadas migration `003-tickets.sql`, serviço compartilhado de compra, leitura por participante, processamento idempotente, processo worker e proteção de redução da lotação. Ticket + job compartilham transação; lock sempre evento -> ingresso -> job.
4. `bash scripts/acceptance.sh all`: **29/29 PASS**, mais provas de reinício F01 e recuperação F03. PostgreSQL de teste em tmpfs, separado do banco de uso local; nenhuma porta publicada. Containers de aceitação removidos pelo trap.

## Resultados observados

| Evidência | Resultado |
|---|---|
| Reserva sem esperar gateway | Resposta 303 para ingresso próprio em menos de 1,5s; status pending, vaga ocupada, código único e snapshot de preço. |
| Final 0001 | confirmed, 3,027s |
| Final 0002 | declined, 3,026s |
| Final 0003 | confirmed, 35,055s |
| Final 0004 | declined, 35,054s |
| Outro final válido (9999) | declined, 3,019s |
| Duas rodadas de 30 compras / 5 vagas | Cada rodada: 5 reservas e 25 respostas 409 com Ingressos esgotados; ocupação final 5. |
| Edição concorrente com compra | Dez eventos; em cada disputa uma operação aceita e outra recusada; ocupação <= lotação. |
| Preço/lotação | Redução de 2 ocupados para 1 rejeitada; aumento para 3 aceito; novos ingressos R$30, anteriores R$25. |
| Acesso | Visitante 401, organizador 403; outro participante não lista nem acessa ingresso alheio (404); sessão determina dono/canal, CSRF obrigatório. |
| Entrada inválida/indisponibilidade | Cartão inválido 422; evento inexistente, draft ou cancelled 404; sem ingresso/job parcial. |
| Duplicidade | Oito processamentos concorrentes do mesmo job, seguidos de repetição: mesmo ingresso/resultado/processed_at e ocupação, sem duplo efeito. |
| Worker parado/reiniciado | Compra rápida persiste pending após 3,5s com worker parado; reinício web/worker conclui o mesmo ingresso uma única vez. |
| Regressão | 11 testes F01, sessão/seed após reinício e 10 testes F02 aprovados. |

Os tempos são medidos entre `tickets.created_at` e `payment_jobs.processed_at` no PostgreSQL, com worker e prazos padrão reais. Observação HTTP/SQL confirma estados; a prova de indisponibilidade intencional não é usada para medir o gateway normal.

## Limitações explícitas

- Testes do implementador usam os formulários por HTTP e verificam o HTML e o banco; não alegam execução visual integral no navegador.
- Estados cancelled/refunded são fixtures SQL para provar que o worker não altera terminais; a funcionalidade de cancelamento será F06. Evento cancelled com ticket pending artificial não é confirmado pelo worker; F06 fará a transição do ingresso na transação de cancelamento.
- A agenda é antecipada somente no teste isolado de idempotência; o teste dos cinco finais usa 3s/35s reais.
- A asserção F02 de ausência de compra foi atualizada para verificar que organizador não compra (403), pois a rota passou a existir em F03; demais critérios F02 preservados.
- API parceira continua ausente. O serviço e schema compartilhados estão preparados, mas o adapter/autenticação/API só serão implementados na W4.
- Gate de entrega completo permanece bloqueado por F04–F07, fluxo integrado e PRs obrigatórios; não há aprovação do produto completo.

## Fechamento local

Após o commit de implementação, `bash scripts/up.sh` atualizou a stack principal: web, db e worker saudáveis; `/health` informa F03 e productReady false; três migrations aplicadas. Banco de uso local preservado com três contas seed e zero eventos/ingressos/jobs de teste. A execução do gate completo passou nos 29 testes e reinícios e exibiu o bloqueio esperado por funcionalidades/PRs restantes. O script encerra com 2; o wrapper PowerShell/WSL reportou código 1, portanto essa captura externa não é usada para afirmar um código bash observado.

[Avaliação independente](reports/2026-12-02T225722-0300-97ae509.md) do commit `97ae5093d2179105cbd955dcf28da05a5b9f0996`: todos os cinco AC03 e CF02/CF03 PASS. Reexecução independente registra exit 0 da aceitação. O fechamento altera somente documentação/estado e adiciona relatório/evidências, preservando código e testes avaliados. Integração local prevista por fast-forward; nenhuma publicação ou envio.
