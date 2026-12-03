# F05 — contrato verificável

Estado: implementação local disponível para avaliação independente. Os testes do implementador não constituem aprovação deste contrato.

## Pré-requisitos da avaliação futura
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F01, F02, F03.

Interface de teste: `bash scripts/acceptance.sh F05`, usando stack descartável `compose.test.yaml`, sem portas publicadas ou volume persistente. `bash scripts/acceptance.sh all` nesta branch cobre F01/F02/F03/F05; F04 pertence à outra branch paralela. O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. Fixtures podem preparar estados ainda sem UI em waves anteriores, com essa limitação explícita no relatório; fluxo final exige integração real.

`tests/f05.test.mjs` compra pela UI e aguarda o worker real para confirmed/declined; pending usa final lento. A fixture SQL de evento cancelled e ingresso refunded serve somente para combinar erros e comprovar precedência R10, sem implementar F06. A concorrência usa 30 POSTs simultâneos do mesmo código: 1 Entrada liberada, 29 Ingresso já utilizado, status confirmed e timestamp estável na repetição. Os testes verificam o HTML da gestão e o banco; não substituem a inspeção visual do avaliador.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC05-01 | R10 | Na gestão, testar código inexistente/de outro evento, ingresso pendente/recusado, confirmado e repetição. | Aplicar ordem e mensagens literais: Ingresso inválido para este evento; Evento cancelado; Ingresso não confirmado; Ingresso já utilizado; Entrada liberada. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC05-02 | R09, R10 | Fazer check-in do confirmado e repetir; testar código de outro evento e chamadas simultâneas do mesmo ingresso. | checkedIn separado do status; ingresso segue confirmed; somente uma entrada liberada; repetição não altera contagem. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC05-03 | R13 | Outro organizador, participante e visitante tentam o endpoint de check-in diretamente. | Nenhuma entrada é autorizada nem há vazamento de dados de outro evento. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF06 | F01 | AC05-03 | Papel e sessão restringem check-in. |
| CF07 | F02 | AC05-01 | Código é validado contra o evento da URL, respeitando dono e estado. |
| CF08 | F03 | AC05-02 | Código/status de ingresso alimenta check-in sem mudar confirmed. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
