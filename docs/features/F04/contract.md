# F04 — contrato verificável

Estado: contrato implementado e exercitado pelo implementador; aprovação independente pendente. Resultados de implementação em [evidências](implementation-evidence.md).

## Pré-requisitos da avaliação futura
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F02, F03.

Interface de teste: `bash scripts/acceptance.sh F04`, disponível em stack descartável exclusiva `compose.test.yaml`, sem portas publicadas ou dados do produto. `bash scripts/acceptance.sh all` executa F01–F04 nesta branch, incluindo reinícios F01/F03. O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. Fixtures preparam evento cancelado, checked_in_at e status terminais; não comprovam operações F05/F06. A integração posterior deve exercitar essas operações reais.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC04-01 | R02, R05 | GET /api/partner/events após rascunho, publicação, compra e recusa. | 200 com array de id/name/startsAt/priceCents/availableSeats, IDs strings; somente publicados não cancelados e vagas coerentes com UI. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC04-02 | R06, R09 | POST compra válida pela API e GET ingresso, inclusive um comprado pela UI. | POST 202 com ticketId/code/status=pending; GET 200 com ticketId/code/eventId/status/checkedIn. Compra API não vincula conta de participante. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC04-03 | R02, R07 | Testar chave ausente/inválida nas três rotas; corpo inválido; evento ausente/rascunho; esgotamento; ingresso inexistente. Combinar erros. | Ordem: 401 unauthorized antes de tudo; compra: 422 invalid_request antes de 404 event_not_available antes de 409 sold_out. Consulta ausente: 404 ticket_not_found. Nenhum ingresso em erro. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC04-04 | R05, R07, R08 | Duas rodadas, cada uma em evento novo de 5 vagas, disparam 30 POSTs concorrentes com final 0001. | Cada rodada: exatamente 5 respostas 202 e 25 respostas 409 sold_out; em até 10s, cinco confirmados e zero vagas. Reutilizar a mesma regra de reserva da UI. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF04 | F02 | AC04-01 | Publicação e disponibilidade filtram listagem API. |
| CF05 | F03 | AC04-04 | UI/API compartilham ocupação; carga HTTP nunca ultrapassa limite. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
