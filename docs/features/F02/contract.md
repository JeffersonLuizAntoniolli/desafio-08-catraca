# F02 — contrato verificável

Estado: implementação disponível; veredito independente em [project-state.json](../../../project-state.json). Critérios de aceite preservados.

## Pré-requisitos da avaliação futura
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F01.

Interface de teste: `bash scripts/acceptance.sh F02`. Para regressão conjunta: `bash scripts/acceptance.sh all`. Banco descartável isolado, sem alterar o ambiente local. O avaliador também verifica os efeitos observáveis abaixo. O teste de cancelled usa fixture SQL declarada; cancelamento real é F06. Lotação com ingressos é F03 e não pode ser declarada aprovada aqui.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC02-01 | R01 | Criar/editar evento com campos válidos, data passada, lotação zero/fracionária e preço zero/negativo. | Nome/local obrigatórios, início futuro em criação e edição, lotação inteira >=1 e preço >0; inválidos não persistem. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC02-02 | R02 | Criar rascunho, visitar vitrine deslogado, publicar e atualizar vitrine. | Rascunho ausente; publicado visível. Política central de disponibilidade preparada para cancelamento. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC02-03 | R04 | Abrir a URL própria de gestão e editar/publicar evento. | URL estável por ID; decisões de layout reservam check-in, cancelamento e painel para as features posteriores. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC02-04 | R13 | A cria evento. B, participante e visitante tentam listar/ler/alterar/publicar por URL e requisição direta. | Só A vê/opera seu evento. B não recebe nome, números nem ingressos. Participante/visitante não entram na área. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF01 | F01 | AC02-04 | Identidade e papel impedem gestão por outro organizador/participante/visitante. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
