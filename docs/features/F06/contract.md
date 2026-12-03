# F06 — contrato verificável

Estado: implementação disponível para validação local; aprovação independente registrada no estado somente após relatório PASS. Critérios abaixo preservados.

## Pré-requisitos da avaliação
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F02, F03, F04, F05.

Interface de teste disponível: `bash scripts/acceptance.sh F06`; `all` inclui regressões e integração W4. O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. O teste principal realiza compras/pagamentos/cancelamento reais da simulação, sem fixture de estado e com observação após 10s do cancelamento e 45s da compra lenta. Fixtures de vencimento são usadas somente para controlar a ordem da disputa entre worker e cancelamento, separadamente da prova de tempo real.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC06-01 | R02, R05, R11 | Cancelar publicado com ingressos confirmados e pendentes; consultar UI/API e tentar editar/publicar/comprar. | Sai da vitrine/API, não permite edição/republicação/venda, compra API 404 event_not_available, vagas disponíveis zero. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC06-02 | R08, R11 | Comprar com 0003 e 0001, esperar o rápido confirmar e cancelar antes de 30s; consultar após 10s e após 45s da compra lenta. | Em até 10s, confirmado refunded e pendente cancelled; resposta tardia não muda os estados, em ambos os canais. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC06-03 | R10, R11 | Após cancelar, tentar check-in do ingresso previamente confirmado. Tentar cancelar rascunho e agir como outro organizador. | Evento cancelado aparece no campo ou no lugar dele; cancelamento restrito ao dono de evento publicado e irreversível; histórico do ingresso preservado. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF09 | F02 | AC06-01 | Cancelamento torna evento indisponível e impede edição/republicação. |
| CF10 | F03 | AC06-02 | Pagamentos rápidos/lentos não revertem cancelamento terminal. |
| CF11 | F04 | AC06-01 | API deixa de listar/vender cancelado e expõe status terminal por ticket. |
| CF12 | F05 | AC06-03 | Check-in de evento cancelado fica bloqueado. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
