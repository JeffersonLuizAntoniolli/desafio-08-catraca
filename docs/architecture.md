# Decisões técnicas — planejamento

Identidade/acesso (F01), eventos/vitrine (F02), compra/pagamento (F03), API de parceiros (F04), check-in (F05) e cancelamento (F06) implementados; F07 continua planejamento. As decisões delimitam o mínimo necessário ao brief.

## Stack e ambiente

Node.js 24 LTS, Express 5, PostgreSQL 17 e Docker Compose. Interface HTML renderizada no servidor, com formulários e reload; produto e API na mesma origem. Testes pelo runner `node:test`, HTTP e automação de navegador para o fluxo visual. O runner de navegador e seu navegador serão containerizados quando os testes de UI forem implementados, sem exigir instalação além dos pré-requisitos do enunciado.

PostgreSQL permite reserva transacional por evento. Express mantém UI e API no mesmo processo e reaproveita os serviços. Worker Node separado implementado em F03 para o gateway simulado; jobs ficam no mesmo banco. Não há requisito para Redis, SPA, provedor de IA ou pagamento real.

Base atual: `web` com F01–F06, `/health`, `db` e `worker`; migrations de users/sessions/events/tickets/payment_jobs e seed idempotente de contas. W4/F06 não alteraram migrations nem o serviço compartilhado de compra. Bind público apenas em `127.0.0.1:3188`; banco e worker sem porta publicada. `.env` opcional e ignorado; valores locais padrão permitem subir sem copiar arquivo. Docker aguarda banco saudável antes do web; o web aplica migrations/seed antes de escutar; worker aguarda web saudável e expõe healthcheck interno na porta 3001.

F04 monta o adaptador `/api/partner` antes dos parsers e das sessões da UI: chave inválida é rejeitada antes do corpo. A compra reutiliza `purchaseTicket` e não vincula conta por e-mail; consulta lê ambos os canais. F05 acrescenta somente o serviço de check-in e o formulário na gestão: lock evento -> ingresso, dono na consulta do evento, ordem literal R10 e escrita exclusiva de checked_in_at. A integração observa checkedIn na API após a operação real de check-in.

F06 cancela o publicado do dono em uma transação com lock do evento, depois ingressos e jobs. Atualiza confirmed -> refunded e pending -> cancelled; preserva declined, códigos, preços e histórico de check-in. Encerra jobs ainda pendentes como processed. Repetição em cancelled não escreve novamente; worker após o lock observa evento/ingresso/job terminais. Não há fila extra ou estorno financeiro real. A UI cancelada informa zero vagas; vitrine/API excluem o evento, venda/edição/publicação/check-in já revalidam seu estado.

## Organização prevista

- `src/http/`: rotas, autenticação e formulários HTML.
- `src/services/`: regras compartilhadas de eventos, compra, check-in, cancelamento e painel.
- `src/db/`: migrations SQL, seed e consultas.
- `src/worker/`: execução persistida do gateway simulado.
- `tests/`: testes automatizados de domínio, HTTP, concorrência e fluxo de UI.

Os caminhos de identidade, HTTP e DB foram criados em F01; serviço/rotas de eventos em F02; worker, compra e domínio de ingressos em F03. Evitar interfaces vazias e camadas adicionais sem necessidade.

## Modelo compartilhado implementado

| Tabela | Campos relevantes e invariantes |
|---|---|
| users | id string, name, email único, password_hash, role participant/organizer; role não vem do cadastro público. |
| sessions | token opaco/hash, user_id, expires_at; logout remove/revoga. |
| events | id string, owner_id, name, starts_at, location, capacity inteiro >=1, price_cents >0, state draft/published/cancelled. |
| tickets | id string, event_id, buyer_email, participant_id opcional, channel web/partner, code único, status, price_cents capturado, checked_in_at opcional. |
| payment_jobs | ticket_id único, due_at, simulated_result, state, processed_at; ticket e job na mesma transação. |

Não guardar cartão completo; somente final/resultado da simulação. Ingressos da API não são associados a participante pelo e-mail. checkedIn é derivado de checked_in_at; não é status.

## Estados e prazos

Evento: `draft -> published -> cancelled`; cancelamento terminal. Rascunho não vende; cancelado não edita/republica.

Ingresso: `pending -> confirmed` ou `declined`; cancelamento: `pending -> cancelled`, `confirmed -> refunded`. `declined`, `cancelled` e `refunded` são terminais. Check-in não altera status. Job concluído/repetido só pode atualizar pending, e nunca quando evento está cancelado.

Gateway padrão: final 0001 aprova em 2–5s; 0002 recusa em 2–5s; 0003 aprova em 30–40s; 0004 recusa em 30–40s; outro final válido recusa em 2–5s. Usar alvos de 3s e 35s e medir resultado observado, com poll curto do worker. Cartão não string de 16 dígitos é inválido antes da reserva. Testes podem controlar relógio em nível unitário, mas o aceite usa tempos padrão reais.

## R07: protocolo de concorrência

1. Iniciar transação READ COMMITTED e bloquear linha do evento com `SELECT ... FOR UPDATE`.
2. Revalidar estado/autoridade; contar tickets pending + confirmed **depois de obter o lock**, em nova consulta.
3. Se capacity - ocupados <=0, recusar sem inserir. Caso contrário inserir um ticket e job com preço vigente e commit.
4. Edição de lotação, compra, resposta de pagamento, cancelamento e check-in seguem a ordem de lock **evento -> ingresso -> job**. Nenhum escritor de ocupação ignora o protocolo.
5. Worker espera fora de transação, obtém o lock do evento antes de atualizar o ingresso e revalida status. Nunca manter transação aberta durante 35s nem bloquear job primeiro e depois evento.

F02 implementa lock/edição; F03 acrescenta contagem de ingressos e a proteção de redução da lotação. A conclusão de R03 é avaliada com F03. F06 atualiza ingressos e jobs na mesma transação; este MVP não precisa de uma segunda fila para estorno simulado. A prova de reserva inclui carga HTTP em dois eventos novos, além da concorrência entre edição e compra; F06 prova também disputa compra/cancelamento e as duas ordens entre pagamento e cancelamento.

## UI e contratos internos previstos

| Caminho proposto | Função | Responsável |
|---|---|---|
| `/` | Vitrine pública | F02 |
| `/register`, `/login`, `/logout` | Contas/sessões por formulários | F01 |
| `/my-tickets` | Somente ingressos do participante autenticado | F03 |
| `/events/:id/purchases` | Compra da vitrine, POST | F03 |
| `/organizer/events` | Lista própria e criação | F02 |
| `/organizer/events/:id` | URL própria de gestão e edição | F02 |
| `/organizer/events/:id/publish` | Publicação POST | F02 |
| `/organizer/events/:id/check-in` | Check-in POST | F05 |
| `/organizer/events/:id/cancel` | Cancelamento POST | F06 |
| Painel na própria gestão | Métricas, sem página extra obrigatória | F07 |

Esses caminhos internos são decisões nossas; o contrato externo fixo está em [api-contract.md](api-contract.md). Mensagens de check-in são literais e nesta ordem: código inexistente/outra origem de evento → **Ingresso inválido para este evento**; evento cancelado → **Evento cancelado**; não confirmed → **Ingresso não confirmado**; checkedIn → **Ingresso já utilizado**; senão **Entrada liberada**. No cancelado pode-se substituir todo o campo pela mensagem Evento cancelado.

## Referências primárias consultadas

- [Node: versões e suporte LTS](https://nodejs.org/en/about/previous-releases).
- [Docker: saúde e ordem de inicialização](https://docs.docker.com/compose/how-tos/startup-order/).
- [PostgreSQL 17: bloqueio de linhas e transações](https://www.postgresql.org/docs/17/explicit-locking.html).

Essas fontes fundamentam decisões técnicas; os requisitos de produto vêm exclusivamente do enunciado.
