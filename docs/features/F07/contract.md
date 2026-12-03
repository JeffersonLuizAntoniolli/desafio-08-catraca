# F07 — contrato verificável

Estado: contrato preservado; avaliação independente da main publicada aprovada em 03/12/2026, incluindo AC07-04 e PRs reais. Relatório mais recente em project-state.json; critérios abaixo permanecem exigidos para futuras verificações.

## Pré-requisitos da avaliação futura
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F02, F03, F04, F05, F06.

Interfaces disponíveis: `bash scripts/acceptance.sh F07` e `bash scripts/final-flow.sh`. O segundo verifica o fluxo funcional em ambiente isolado, mas não substitui a auditoria dos PRs e da main exigida em AC07-04. O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. Fixtures podem preparar estados ainda sem UI em waves anteriores, com essa limitação explícita no relatório; fluxo final exige integração real.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC07-01 | R03, R05, R12 | Duas compras de R$100 e uma de R$150, misturando UI/API; consultar painel e fazer um check-in. | Confirmados 3, pendentes 0, vagas 0, receita R$350, estornados 0; check-ins muda de 0 para 1 sem reduzir confirmados. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC07-02 | R11, R12 | Cancelar evento com um confirmado e um pendente, esperar processamento e consultar painel. | Confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1; recusados/cancelados não somam receita. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC07-03 | R04, R13 | Abrir painel na gestão como dono, outro organizador, participante e visitante. | Painel na URL própria; só dono acessa dados e números, inclusive por URL direta. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC07-04 | R01, R02, R03, R04, R05, R06, R07, R08, R09, R10, R11, R12, R13 | Em clone limpo da main, executar docs/evaluator-flow.md integralmente, gates, down e up novamente. | Todos os 18 passos passam; seed repetível; down encerra containers/portas; evidência final cita commit realmente testado. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF13 | F02 | AC07-03 | Painel é específico da URL e do proprietário do evento. |
| CF14 | F03 | AC07-01 | Preço histórico/status governam receita e ocupação do painel. |
| CF15 | F04 | AC07-01 | Compras API somam junto das compras UI. |
| CF16 | F05 | AC07-01 | Check-in incrementa apenas sua métrica; confirmados/receita preservados. |
| CF17 | F06 | AC07-02 | Cancelamento zera receita/ocupação/check-ins válidos e soma estornados. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
