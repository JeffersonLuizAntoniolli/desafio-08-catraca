# PRD — Catraca

Estado: F01–F06 implementadas e aprovadas por avaliação independente; F07 com painel e fluxo local validados independentemente; AC07-04 em nova avaliação da main publicada; PRs W4 reais integrados. Estado detalhado em [project-state.json](../project-state.json).
Fonte: [enunciado Full Cycle](https://plataforma.fullcycle.com.br/courses/a091b0fe-a5c6-4287-a3d3-1ec61defcfd3/420/224/266/conteudos?projeto=70&fase=311), conferido em 02/12/2026 (America/Sao_Paulo).

## Objetivo e usuários
MVP local de eventos pequenos, com venda de um ingresso por compra e integridade entre venda, check-in, cancelamento e receita. Visitante vê vitrine; participante se cadastra, entra/sai e compra/vê os próprios ingressos; organizador da seed opera os próprios eventos; parceiro usa chave na API.

Sucesso: 100% das regras R01–R13 e dos 18 passos do avaliador verificados na main, todas as features aprovadas por avaliador independente e uma wave paralela comprovada por PRs. Este documento não representa aprovação do produto.

## Regras rastreadas
| Regra | Obrigação |
|---|---|
| R01 | Nome, início futuro ao criar/editar, local, lotação inteira >=1, preço >0. |
| R02 | Evento nasce rascunho; somente publicado não cancelado é listado e vende. |
| R03 | Lotação >= ocupação; novo preço só em novas compras. |
| R04 | Gestão de cada evento em URL própria: edição, publicação, cancelamento, check-in e painel. |
| R05 | Ocupadas = pending + confirmed; disponíveis = lotação - ocupadas; cancelado tem zero disponíveis. |
| R06 | Uma compra gera um ingresso pending e ocupa vaga sem esperar gateway. |
| R07 | Sem ultrapassar lotação, inclusive concorrência; UI Ingressos esgotados; API sold_out. |
| R08 | Aprovação confirma; recusa libera vaga e marca declined. |
| R09 | Código único e Meus ingressos com evento/status/código. |
| R10 | Ordem e mensagens exatas do check-in, com checkedIn separado do status. |
| R11 | Cancelamento irreversível de publicado: some, não vende/edita/republica; em <=10s confirmed -> refunded e pending -> cancelled; resposta tardia inócua. |
| R12 | Painel inclui ambos os canais, receita pelo preço histórico somente de confirmed e demais métricas do brief. |
| R13 | Organizador só vê/opera próprios eventos; participante/visitante sem acesso à área. |

## Features: provides/consumes
| ID | Feature | Consome | Provê | Wave |
|---|---|---|---|---|
| F01 | Identidade e acesso | nenhuma | Identidade autenticada, papel e sessão; seed das três contas. | W1 |
| F02 | Eventos e vitrine | F01 | Evento com proprietário, estado e preço; listagem pública; URL de gestão; bloqueio transacional do evento. | W2 |
| F03 | Compra e pagamento simulado | F01, F02 | Serviço único de compra para UI/API, ingressos e leitura, vagas ocupadas/disponíveis, jobs de pagamento persistidos. | W3 |
| F04 | API de parceiros | F02, F03 | Três rotas HTTP fixas e compras do canal parceiro usando o mesmo domínio. | W4 |
| F05 | Check-in | F01, F02, F03 | checked_in_at/checkedIn e operação atômica de check-in na URL de gestão. | W4 |
| F06 | Cancelamento integrado | F02, F03, F04, F05 | Estado terminal do evento e ingressos, propagado para disponibilidade, gateway e check-in. | W5 |
| F07 | Painel e fechamento integrado | F02, F03, F04, F05, F06 | Painel derivado dos ingressos e prova integrada do fluxo do avaliador. | W6 |

## Grafo de dependências
As arestas abaixo são exaustivas; cada uma tem pelo menos um critério CF na tabela seguinte.
```mermaid
graph LR
  F01 --> F02
  F01 --> F03
  F02 --> F03
  F02 --> F04
  F03 --> F04
  F01 --> F05
  F02 --> F05
  F03 --> F05
  F02 --> F06
  F03 --> F06
  F04 --> F06
  F05 --> F06
  F02 --> F07
  F03 --> F07
  F04 --> F07
  F05 --> F07
  F06 --> F07
```

## Critérios de aceite por feature
### F01 — Identidade e acesso

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC01-01 | R13 | Cadastrar participante pela interface com nome, e-mail e senha; entrar, sair e tentar acessar novamente área autenticada. | Conta criada somente como participante; login funciona; logout invalida a sessão. Campos inválidos/duplicados são rejeitados sem criar outra conta. |
| AC01-02 | R13 | Rodar a seed duas vezes e autenticar organizadores A/B e participante. Tentar cadastro como organizador. | Exatamente as mesmas três contas de seed; organizador não pode ser criado pelo cadastro público. |
| AC01-03 | R13 | Visitante e participante abrem área de organizador e tentam operações HTTP diretamente. | Nenhum dado ou operação de organizador é liberado; verificações são feitas no servidor, não apenas no menu. |

### F02 — Eventos e vitrine

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC02-01 | R01 | Criar/editar evento com campos válidos, data passada, lotação zero/fracionária e preço zero/negativo. | Nome/local obrigatórios, início futuro em criação e edição, lotação inteira >=1 e preço >0; inválidos não persistem. |
| AC02-02 | R02 | Criar rascunho, visitar vitrine deslogado, publicar e atualizar vitrine. | Rascunho ausente; publicado visível. Política central de disponibilidade preparada para cancelamento. |
| AC02-03 | R04 | Abrir a URL própria de gestão e editar/publicar evento. | URL estável por ID; decisões de layout reservam check-in, cancelamento e painel para as features posteriores. |
| AC02-04 | R13 | A cria evento. B, participante e visitante tentam listar/ler/alterar/publicar por URL e requisição direta. | Só A vê/opera seu evento. B não recebe nome, números nem ingressos. Participante/visitante não entram na área. |

### F03 — Compra e pagamento simulado

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC03-01 | R05, R06, R09 | Participante compra um ingresso; consultar Meus ingressos e vagas antes do gateway. Outro participante tenta ler o ingresso. | Compra retorna pendente sem esperar gateway, ocupa uma vaga e gera código único; dono vê evento/status/código; outro participante não acessa o ingresso. |
| AC03-02 | R08 | Comprar com finais 0001, 0002, 0003, 0004 e outro final válido; observar status e tempo. | 0001 aprova e 0002/outro recusam em 2–5s; 0003 aprova e 0004 recusa em 30–40s. Recusa libera vaga. Não armazenar PAN completo. |
| AC03-03 | R06, R07 | Comprar com cartão diferente de 16 dígitos, evento rascunho/indisponível e evento esgotado. Disparar concorrência sobre serviço de compra. | Entrada inválida não cria ingresso; indisponível não vende; esgotado mostra Ingressos esgotados; nenhuma transação ultrapassa lotação. |
| AC03-04 | R03, R05 | Após duas vagas ocupadas, reduzir lotação para 1; aumentar para 3; alterar preço e comprar novamente. Concorrer edição de lotação e compra sobre o mesmo evento. | Redução rejeitada, aumento aceito; ingressos anteriores mantêm preço original; somente nova compra usa novo preço. Em qualquer ordem de execução, ocupação nunca excede a lotação persistida. |
| AC03-05 | R08 | Reprocessar o mesmo job de pagamento e conferir ingresso/ocupação. | Somente pending pode ser concluído; resultado duplicado não gera ingresso nem libera vaga duas vezes. |

### F04 — API de parceiros

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC04-01 | R02, R05 | GET /api/partner/events após rascunho, publicação, compra e recusa. | 200 com array de id/name/startsAt/priceCents/availableSeats, IDs strings; somente publicados não cancelados e vagas coerentes com UI. |
| AC04-02 | R06, R09 | POST compra válida pela API e GET ingresso, inclusive um comprado pela UI. | POST 202 com ticketId/code/status=pending; GET 200 com ticketId/code/eventId/status/checkedIn. Compra API não vincula conta de participante. |
| AC04-03 | R02, R07 | Testar chave ausente/inválida nas três rotas; corpo inválido; evento ausente/rascunho; esgotamento; ingresso inexistente. Combinar erros. | Ordem: 401 unauthorized antes de tudo; compra: 422 invalid_request antes de 404 event_not_available antes de 409 sold_out. Consulta ausente: 404 ticket_not_found. Nenhum ingresso em erro. |
| AC04-04 | R05, R07, R08 | Duas rodadas, cada uma em evento novo de 5 vagas, disparam 30 POSTs concorrentes com final 0001. | Cada rodada: exatamente 5 respostas 202 e 25 respostas 409 sold_out; em até 10s, cinco confirmados e zero vagas. Reutilizar a mesma regra de reserva da UI. |

### F05 — Check-in

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC05-01 | R10 | Na gestão, testar código inexistente/de outro evento, ingresso pendente/recusado, confirmado e repetição. | Aplicar ordem e mensagens literais: Ingresso inválido para este evento; Evento cancelado; Ingresso não confirmado; Ingresso já utilizado; Entrada liberada. |
| AC05-02 | R09, R10 | Fazer check-in do confirmado e repetir; testar código de outro evento e chamadas simultâneas do mesmo ingresso. | checkedIn separado do status; ingresso segue confirmed; somente uma entrada liberada; repetição não altera contagem. |
| AC05-03 | R13 | Outro organizador, participante e visitante tentam o endpoint de check-in diretamente. | Nenhuma entrada é autorizada nem há vazamento de dados de outro evento. |

### F06 — Cancelamento integrado

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC06-01 | R02, R05, R11 | Cancelar publicado com ingressos confirmados e pendentes; consultar UI/API e tentar editar/publicar/comprar. | Sai da vitrine/API, não permite edição/republicação/venda, compra API 404 event_not_available, vagas disponíveis zero. |
| AC06-02 | R08, R11 | Comprar com 0003 e 0001, esperar o rápido confirmar e cancelar antes de 30s; consultar após 10s e após 45s da compra lenta. | Em até 10s, confirmado refunded e pendente cancelled; resposta tardia não muda os estados, em ambos os canais. |
| AC06-03 | R10, R11 | Após cancelar, tentar check-in do ingresso previamente confirmado. Tentar cancelar rascunho e agir como outro organizador. | Evento cancelado aparece no campo ou no lugar dele; cancelamento restrito ao dono de evento publicado e irreversível; histórico do ingresso preservado. |

### F07 — Painel e fechamento integrado

| ID | Regras | Cenário | Resultado obrigatório |
|---|---|---|---|
| AC07-01 | R03, R05, R12 | Duas compras de R$100 e uma de R$150, misturando UI/API; consultar painel e fazer um check-in. | Confirmados 3, pendentes 0, vagas 0, receita R$350, estornados 0; check-ins muda de 0 para 1 sem reduzir confirmados. |
| AC07-02 | R11, R12 | Cancelar evento com um confirmado e um pendente, esperar processamento e consultar painel. | Confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1; recusados/cancelados não somam receita. |
| AC07-03 | R04, R13 | Abrir painel na gestão como dono, outro organizador, participante e visitante. | Painel na URL própria; só dono acessa dados e números, inclusive por URL direta. |
| AC07-04 | R01, R02, R03, R04, R05, R06, R07, R08, R09, R10, R11, R12, R13 | Em clone limpo da main, executar docs/evaluator-flow.md integralmente, gates, down e up novamente. | Todos os 18 passos passam; seed repetível; down encerra containers/portas; evidência final cita commit realmente testado. |

## Critérios cross-feature por dependência
Cada CF é obrigatório e é verificado pelo cenário AC indicado no contrato consumidor.
| ID | Provedor → consumidor | AC/contrato responsável | Resultado integrado |
|---|---|---|---|
| CF01 | F01 → F02 | AC02-04 / [F02](features/F02/contract.md) | Identidade e papel impedem gestão por outro organizador/participante/visitante. |
| CF02 | F01 → F03 | AC03-01 / [F03](features/F03/contract.md) | Compra da UI pertence à sessão e aparece somente para seu participante. |
| CF03 | F02 → F03 | AC03-04 / [F03](features/F03/contract.md) | Lotação e preço do evento governam reserva e snapshot de compra, inclusive ajuste concorrente. |
| CF04 | F02 → F04 | AC04-01 / [F04](features/F04/contract.md) | Publicação e disponibilidade filtram listagem API. |
| CF05 | F03 → F04 | AC04-04 / [F04](features/F04/contract.md) | UI/API compartilham ocupação; carga HTTP nunca ultrapassa limite. |
| CF06 | F01 → F05 | AC05-03 / [F05](features/F05/contract.md) | Papel e sessão restringem check-in. |
| CF07 | F02 → F05 | AC05-01 / [F05](features/F05/contract.md) | Código é validado contra o evento da URL, respeitando dono e estado. |
| CF08 | F03 → F05 | AC05-02 / [F05](features/F05/contract.md) | Código/status de ingresso alimenta check-in sem mudar confirmed. |
| CF09 | F02 → F06 | AC06-01 / [F06](features/F06/contract.md) | Cancelamento torna evento indisponível e impede edição/republicação. |
| CF10 | F03 → F06 | AC06-02 / [F06](features/F06/contract.md) | Pagamentos rápidos/lentos não revertem cancelamento terminal. |
| CF11 | F04 → F06 | AC06-01 / [F06](features/F06/contract.md) | API deixa de listar/vender cancelado e expõe status terminal por ticket. |
| CF12 | F05 → F06 | AC06-03 / [F06](features/F06/contract.md) | Check-in de evento cancelado fica bloqueado. |
| CF13 | F02 → F07 | AC07-03 / [F07](features/F07/contract.md) | Painel é específico da URL e do proprietário do evento. |
| CF14 | F03 → F07 | AC07-01 / [F07](features/F07/contract.md) | Preço histórico/status governam receita e ocupação do painel. |
| CF15 | F04 → F07 | AC07-01 / [F07](features/F07/contract.md) | Compras API somam junto das compras UI. |
| CF16 | F05 → F07 | AC07-01 / [F07](features/F07/contract.md) | Check-in incrementa apenas sua métrica; confirmados/receita preservados. |
| CF17 | F06 → F07 | AC07-02 / [F07](features/F07/contract.md) | Cancelamento zera receita/ocupação/check-ins válidos e soma estornados. |

## Waves e ponto de parada
[Plano de waves](waves.md): W0 preparação; W1 F01; W2 F02; W3 F03; W4 F04 + F05 em paralelo; W5 F06; W6 F07. O usuário autorizou publicação, integração dos PRs e validação final em 03/12/2026; envio à Full Cycle segue não autorizado.

## Fora de escopo
Deploy/hospedagem, pagamento real, IA no produto, e-mail/notificações, aplicativo mobile, refinamento visual, cadastro de organizador, múltiplos ingressos por compra, mapa de assentos, cancelamento/transferência pelo participante e atualização em tempo real. Reload é suficiente. Não adicionar Redis, microsserviços ou infraestrutura de observabilidade; logs de teste/evidências bastam. Fuso UTC internamente e apresentação documentada; testes usam datas com pelo menos um dia de folga.

## Aceite do processo
Subida única com seed; down encerra tudo; gates com testes na main; seed idempotente com duas contas organizadoras e uma participante; modo padrão sem chave real. Cada feature tem spec/plano/contrato e relatório imutável com data, commit, ferramenta/modelo e evidência por item, aprovado por contexto independente. Estado aponta para o relatório mais recente. Pelo menos uma wave com commits sobrepostos e PRs integrados/listados no README. [Fluxo completo](evaluator-flow.md).
