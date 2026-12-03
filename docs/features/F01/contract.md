# F01 — contrato verificável

Estado: contrato planejado; nenhum item foi executado/aprovado nesta etapa.

## Pré-requisitos da avaliação futura
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: infraestrutura W0.

Interface de teste a implementar: `bash scripts/acceptance.sh F01` (ainda não existe; não é comando disponível nesta fase). O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. Fixtures podem preparar estados ainda sem UI em waves anteriores, com essa limitação explícita no relatório; fluxo final exige integração real.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC01-01 | R13 | Cadastrar participante pela interface com nome, e-mail e senha; entrar, sair e tentar acessar novamente área autenticada. | Conta criada somente como participante; login funciona; logout invalida a sessão. Campos inválidos/duplicados são rejeitados sem criar outra conta. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC01-02 | R13 | Rodar a seed duas vezes e autenticar organizadores A/B e participante. Tentar cadastro como organizador. | Exatamente as mesmas três contas de seed; organizador não pode ser criado pelo cadastro público. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC01-03 | R13 | Visitante e participante abrem área de organizador e tentam operações HTTP diretamente. | Nenhum dado ou operação de organizador é liberado; verificações são feitas no servidor, não apenas no menu. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| Nenhum | — | — | As integrações consumidoras são avaliadas nos seus contratos. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
