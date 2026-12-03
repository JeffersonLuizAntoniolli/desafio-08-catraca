# F03 — contrato verificável

Estado: implementação disponível; veredito independente e commit avaliado constam no estado do projeto quando concluídos. Os critérios abaixo permanecem inalterados.

## Pré-requisitos da avaliação
Clone/worktree limpo no commit avaliado, Docker, Git e shell bash em Linux/macOS ou WSL. Após implementação, `bash scripts/up.sh` sobe produto, worker quando aplicável, migrations e seed. A/B/participante conforme README; navegador e HTTP para contratos públicos. Dependências: F01, F02.

Interface de teste disponível: `bash scripts/acceptance.sh F03`; `all` inclui regressões F01/F02. O avaliador também verifica os efeitos observáveis abaixo, sem aceitar somente a afirmação do implementador. Fixtures podem preparar estados ainda sem UI em waves anteriores, com essa limitação explícita no relatório; fluxo final exige integração real.

## Itens e mapeamento completo do PRD
Cada linha é um item de contrato com o mesmo ID do critério PRD, sem critérios implícitos.
| Item/critério PRD | Regras | Procedimento/entrada | Evidência e resultado esperado |
|---|---|---|---|
| AC03-01 | R05, R06, R09 | Participante compra um ingresso; consultar Meus ingressos e vagas antes do gateway. Outro participante tenta ler o ingresso. | Compra retorna pendente sem esperar gateway, ocupa uma vaga e gera código único; dono vê evento/status/código; outro participante não acessa o ingresso. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC03-02 | R08 | Comprar com finais 0001, 0002, 0003, 0004 e outro final válido; observar status e tempo. | 0001 aprova e 0002/outro recusam em 2–5s; 0003 aprova e 0004 recusa em 30–40s. Recusa libera vaga. Não armazenar PAN completo. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC03-03 | R06, R07 | Comprar com cartão diferente de 16 dígitos, evento rascunho/indisponível e evento esgotado. Disparar concorrência sobre serviço de compra. | Entrada inválida não cria ingresso; indisponível não vende; esgotado mostra Ingressos esgotados; nenhuma transação ultrapassa lotação. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC03-04 | R03, R05 | Após duas vagas ocupadas, reduzir lotação para 1; aumentar para 3; alterar preço e comprar novamente. Concorrer edição de lotação e compra sobre o mesmo evento. | Redução rejeitada, aumento aceito; ingressos anteriores mantêm preço original; somente nova compra usa novo preço. Em qualquer ordem de execução, ocupação nunca excede a lotação persistida. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |
| AC03-05 | R08 | Reprocessar o mesmo job de pagamento e conferir ingresso/ocupação. | Somente pending pode ser concluído; resultado duplicado não gera ingresso nem libera vaga duas vezes. Registrar saída/assertions e HTTP ou screenshot da UI pertinente. |

## Integrações rastreadas
| Critério cross-feature do PRD | Provedor | Item executado neste contrato | Verificação |
|---|---|---|---|
| CF02 | F01 | AC03-01 | Compra da UI pertence à sessão e aparece somente para seu participante. |
| CF03 | F02 | AC03-04 | Lotação e preço do evento governam reserva e snapshot de compra, inclusive ajuste concorrente. |

## Veredito
Cada item recebe PASS/FAIL/BLOCKED com evidência, duração quando houver prazo e commit executado. BLOCKED não é aprovação. Aprovação somente com todos os itens PASS. Avaliação posterior cria outro arquivo; nunca altera relatório já commitado. Nenhum teste manual substitui asserções HTTP/concorrência quando estas são exigidas pelo enunciado.
