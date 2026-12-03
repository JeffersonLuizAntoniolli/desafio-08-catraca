# Desafio 8 — Catraca

**F01–F07 implementadas e aprovadas. PRs reais publicados e integrados; avaliação independente da main: 46/46 testes, 18/18 passos e gate completo com exit 0.** Publicação autorizada em 03/12/2026; envio à Full Cycle continua não autorizado. Veredito independente e status em [project-state.json](project-state.json).

Enunciado: [Catraca: do brief ao produto em modo agente — Full Cycle](https://plataforma.fullcycle.com.br/courses/a091b0fe-a5c6-4287-a3d3-1ec61defcfd3/420/224/266/conteudos?projeto=70&fase=311). Projeto começa do zero, sem repositório-base.

## Como rodar

Pré-requisitos: Git, Docker com Compose e shell bash em Linux/macOS. No Windows, usar WSL Ubuntu com integração do Docker Desktop. Node 24 e PostgreSQL 17 executam em containers; não é preciso instalar dependências Node no host nem criar `.env`.

Na raiz do projeto, pelo WSL, após clonar [este repositório](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca) e selecionar `main`:

```bash
bash scripts/up.sh
bash scripts/gates.sh
bash scripts/down.sh
```

O comando de subida inicia banco/web/worker, aplica migrations e seed idempotentes antes de aceitar HTTP. F01 oferece identidade/acesso; F02 cria/edita/publica eventos; F03 permite comprar e acompanhar pagamentos; F04 oferece a API de parceiros; F05 permite check-in; F06 cancela o evento e os pagamentos de forma integrada. F07 mostra confirmados, pendentes, check-ins, vagas, receita e estornados na gestão do evento; somente o dono acessa. O volume do banco é preservado no down. Nenhum serviço dos demais desafios é alterado.

`bash scripts/gates.sh` valida documentos, roda a aceitação conjunta e o fluxo integrado com down/up em outra stack descartável, usando porta local dinâmica e volume exclusivo. Duração esperada: alguns minutos, incluindo esperas reais de pagamento. `bash scripts/acceptance.sh all` executa 46 testes (11 F01 + 10 F02 + 8 F03 + 6 F04 + 3 F05 + 1 integração W4 + 4 F06 + 3 F07), reinício de sessões/seed e recuperação dos pagamentos após parada do worker, em stack descartável sem portas publicadas e com banco separado em memória. É possível selecionar `F01` a `F07` ou `W4`. Os testes não modificam contas/eventos do ambiente local. A stack de teste é encerrada ao sair. F03 usa tempos reais de até 35s e F06 observa até depois de 45s da compra lenta, sem chave ou pagamento real.

`bash scripts/gates.sh` exige clone limpo da main publicada: roda os 46 testes, fluxo integrado/down/up e auditoria online dos PRs e do histórico temporal. Retorna sucesso apenas quando todas essas verificações passam. `--implemented` roda somente documentação/funcionalidades, sem certificar publicação. `--planning` valida somente documentos/sintaxe. A aprovação independente consta em relatório próprio; o verificador não avalia o próprio trabalho.

## Endereços

- Produto local: `http://localhost:3188` — vitrine pública de eventos publicados. Cadastro em `/register`, login em `/login`, conta em `/account` e área protegida em `/organizer`.
- Eventos próprios/criação em `/organizer/events`; gestão/edição em `/organizer/events/:id`; publicação por formulário nessa mesma página. Datas exibidas e digitadas em UTC; preço em reais, armazenado em centavos.
- Compra por formulário na vitrine (`POST /events/:id/purchases`); retorno imediato 303 para `/my-tickets/:id`, sem esperar gateway. `/my-tickets` lista apenas os ingressos do participante autenticado. Atualizar a página consulta o resultado.
- `/health`: saúde HTTP + consulta ao PostgreSQL, com `phase: F07` e `productReady` derivado da aprovação registrada em project-state.json. Worker tem healthcheck interno próprio na porta 3001 (não publicada).
- API na mesma origem: `GET /api/partner/events`, `POST /api/partner/events/:eventId/purchases`, `GET /api/partner/tickets/:ticketId`; todas exigem `X-Api-Key`. [Payloads e erros](docs/api-contract.md).
- Check-in por formulário na gestão ou `POST /organizer/events/:id/check-in` com `_csrf` e `code`. Somente o dono do evento pode operar; sucesso marca uso, preservando confirmed e preço. Guarda de `/organizer` rejeita visitante (401) e participante (403); evento alheio retorna 404. Compra/leitura de ingressos pela UI exigem participante.
- Cancelamento pelo botão na gestão do evento publicado: `POST /organizer/events/:id/cancel` com `_csrf`. Restrito ao dono e irreversível; repetição é inócua. Rascunho recebe 409. Confirmados passam a refunded, pendentes a cancelled, sem remover ingressos ou histórico de check-in. O evento sai da vitrine/API e deixa de vender, editar, republicar ou aceitar check-in.
- Banco apenas na rede Docker, sem porta no host. Opcional: `CATRACA_PORT` em `.env` altera a porta local; `.env.example` documenta valores públicos de demonstração. `.env` permanece ignorado.

## Credenciais

**Contas ativas após a subida.** Dados fictícios públicos do MVP local, não segredos reais. Seed repetida preserva IDs, papéis e senhas existentes; não sobrescreve contas.

| Papel | Login | Senha local |
|---|---|---|
| Organizador A | organizador.a@example.test | Catraca-A-local-2026! |
| Organizador B | organizador.b@example.test | Catraca-B-local-2026! |
| Participante | participante@example.test | Catraca-P-local-2026! |

Chave pública de parceiro ativa no MVP local: `catraca-partner-local-only` em `X-Api-Key`. Credenciais do banco no Compose são públicas e restritas ao ambiente local. Não há chave de IA ou gateway de pagamento real.

## Mapa dos artefatos

- [AGENTS.md](AGENTS.md) — entrada dos agentes e limites atuais.
- [PRD](docs/PRD.md) — regras, critérios e dependências.
- [Plano das waves](docs/waves.md) — sequência e prova de paralelismo.
- [Arquitetura](docs/architecture.md) e [API fixa](docs/api-contract.md).
- [Protocolo de avaliação](docs/evaluation-protocol.md) e [fluxo do avaliador](docs/evaluator-flow.md).
- [Estado do projeto](project-state.json) e [validação do ambiente](docs/environment-validation.md).

| Feature | Spec | Plano | Contrato | Avaliação |
|---|---|---|---|---|
| F01 Identidade | [Spec](docs/features/F01/spec.md) | [Plano](docs/features/F01/plan.md) | [Contrato](docs/features/F01/contract.md) | [Aprovada — 3/3 itens](docs/features/F01/reports/20261202T222107-5368403.md) |
| F02 Eventos | [Spec](docs/features/F02/spec.md) | [Plano](docs/features/F02/plan.md) | [Contrato](docs/features/F02/contract.md) | [Aprovada — 4 AC + CF01](docs/features/F02/reports/20261202T223500-7206809.md) |
| F03 Compra/pagamento | [Spec](docs/features/F03/spec.md) | [Plano](docs/features/F03/plan.md) | [Contrato](docs/features/F03/contract.md) | [Aprovada — 5 AC + CF02/CF03](docs/features/F03/reports/2026-12-02T225722-0300-97ae509.md) |
| F04 API de parceiros | [Spec](docs/features/F04/spec.md) | [Plano](docs/features/F04/plan.md) | [Contrato](docs/features/F04/contract.md) | [Aprovada — 4 AC + CF04/CF05](docs/features/F04/reports/20261203T135413-0300-d90bbcb.md) |
| F05 Check-in | [Spec](docs/features/F05/spec.md) | [Plano](docs/features/F05/plan.md) | [Contrato](docs/features/F05/contract.md) | [Aprovada — 3 AC + CF06/CF07/CF08](docs/features/F05/reports/20261203T135037-0300-04b92b5.md) |
| F06 Cancelamento | [Spec](docs/features/F06/spec.md) | [Plano](docs/features/F06/plan.md) | [Contrato](docs/features/F06/contract.md) | [Aprovada — 3 AC + CF09/CF10/CF11/CF12](docs/features/F06/reports/20261203T141504-0300-f02c0c8.md) |
| F07 Painel/integração | [Spec](docs/features/F07/spec.md) | [Plano](docs/features/F07/plan.md) | [Contrato](docs/features/F07/contract.md) | [Aprovada — 4 AC + CF13–CF17, main e PRs](docs/features/F07/reports/20261203T150602-0300-0f07aae.md) |

PRs da wave paralela, ambos mergeados: [F04 — API de parceiros #1](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/1) e [F05 — Check-in #2](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/2). Histórico original e sobreposição de 1min57s preservados; [coordenação W4](docs/w4-coordination.md). Integrações posteriores: [F06 — Cancelamento #3](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/3) e [F07 — Painel #4](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/4).

## Decisões

Node 24 + Express e HTML renderizado no servidor para uma interface funcional simples. PostgreSQL oferece transações e bloqueio por evento para impedir excesso de vendas; Compose reúne os processos. A [arquitetura](docs/architecture.md) detalha e referencia as decisões.

R07 usa o mesmo protocolo de lock em compra, edição de lotação, pagamento, check-in e cancelamento. Pagamento assíncrono é um job persistido junto ao ingresso, processado por worker com atrasos simulados do enunciado. Cada avaliação é feita por um agente novo sem contexto do implementador, com relatórios imutáveis e evidências por item.

F01: senhas scrypt com salt, e-mail normalizado/único, cadastro público restrito a participante, sessão persistida com token aleatório (hash no banco), cookies HttpOnly/SameSite=Lax, rotação no login, revogação no logout, expiração e CSRF. Senha de cadastro: 8–128 caracteres. [Detalhes e limites](docs/features/F01/spec.md).

Avaliação independente do código `5368403802178d04b8cc44718a6df30670d00a1b`: 11 testes e prova de reinício aprovados em worktree limpo, mais cadastro/login/logout pela UI e verificação HTTP/SQL independente. Os três itens AC01-01/02/03 receberam PASS. Relatório identifica agente Codex/GPT-6, família declarada pelo ambiente; a variante exata não foi exposta. O relatório é preservado sem edição após seu commit.

F02: todo evento nasce rascunho e pertence à sessão do organizador; só publicado aparece na vitrine. Validações de campos e datas funcionam em criação e edição. Edição/publicação usam lock transacional da linha; o teste observa a espera real no PostgreSQL. A F03 acrescentou a rejeição de lotação abaixo dos ingressos pending + confirmed. O teste de estado cancelado usa fixture SQL explícita, sem implementar cancelamento.

Avaliação independente F02 do commit `720680967427b900d6e124d5d19df28168efb92a`: 21 testes e reinício PASS, mais evidência independente de 44 respostas HTTP/HTML e 26 registros SQL. Os quatro AC e CF01 foram aprovados. A checagem visual confirmou login/formulário; criação/edição/publicação completas no navegador não foram concluídas por limitação CUA no campo de data. O relatório registra essa limitação e fundamenta a aprovação nos efeitos HTTP/HTML/SQL verificáveis, não em um fluxo visual integral.

F03: ingresso pendente reserva vaga e captura o preço vigente. Alterar o preço não muda ingressos anteriores. A transação grava ingresso + job; o worker conclui somente pending de evento published. Reprocessamento não duplica ingresso nem altera estados terminais. O banco armazena apenas resultado e agenda da simulação, sem número completo ou final do cartão.

Para experimentar: entre como organizador, crie/publice evento; saia e entre como participante; use na vitrine um número **sintético de 16 dígitos**, formado por 12 zeros e um dos finais abaixo. Consulte Meus ingressos e atualize o status. Não use cartão real.

| Final | Resultado | Prazo normal |
|---|---|---|
| 0001 | Confirmado | 2–5s |
| 0002 | Recusado | 2–5s |
| 0003 | Confirmado | 30–40s |
| 0004 | Recusado | 30–40s |
| Outro final válido | Recusado | 2–5s |

Alvos do worker: 3s/35s, consulta a cada 100ms. A reserva HTTP não espera esses prazos. Durante parada intencional, jobs permanecem pendentes e são recuperados após reinício; essa indisponibilidade é testada separadamente dos prazos normais. [Validação F03 do implementador](docs/features/F03/implementation-validation.md).

Avaliação independente F03 do commit `97ae5093d2179105cbd955dcf28da05a5b9f0996`: cinco AC e CF02/CF03 PASS, 29 testes e provas de reinício aprovados. Harness próprio registrou compra em 6,683 ms, pagamentos rápidos em cerca de 3,08s e lentos em 35,14s, duas rodadas de 30 compras para cinco vagas, vinte disputas de edição/compra e repetição concorrente do job sem duplicidade. Evidências HTTP/HTML/SQL sanitizadas no [relatório](docs/features/F03/reports/2026-12-02T225722-0300-97ae509.md); não houve inspeção visual pelo avaliador. Relatório preservado após seu commit.

F04/F05 foram implementadas em paralelo e avaliadas por dois novos contextos independentes. A API preserva precedência 401/422/404/409, reserva única compartilhada com a UI e consulta de ambos os canais. Check-in valida dono, sessão/CSRF e R10; 30 chamadas simultâneas liberam uma única entrada. As avaliações usam efeitos HTTP/HTML/SQL, sem alegar inspeção visual de layout. Fixtures de cancelamento foram declaradas, sem implementar F06.

Integração local W4: **39/39 testes PASS**, incluindo ingressos de API/UI, pagamentos reais simulados, check-in efetivo e leitura checkedIn=true na API com status/preço/ocupação preservados. Gate completo manteve exit 2 por F06/F07 e PRs pendentes. [Evidências, hashes e horários](docs/w4-coordination.md).

F06: cancelamento em uma transação, na ordem evento -> ingressos -> jobs. Jobs pendentes são encerrados junto dos ingressos; o worker revalida o estado sob o mesmo lock, inclusive se já estava em execução. Preço, código, vínculo e checked_in_at permanecem como histórico. Estorno é apenas o estado da simulação; não há gateway ou chamada financeira real. [Validação local F06](docs/features/F06/implementation-validation.md).

Avaliação independente F06 do commit `f02c0c8dec5ddc12881962e8696e3dec0cdf929d`: todos os AC/CF PASS, **43/43 testes** e reinícios aprovados. Probes próprios confirmaram cancelamento em 5ms, estados terminais após 10s e 45s, histórico intacto e disputas com compras/worker sem reativação. Evidência funcional HTTP/HTML/SQL, sem alegar inspeção visual. [Relatório](docs/features/F06/reports/20261203T141504-0300-f02c0c8.md).

Não incluir deploy, pagamento real, notificações, app mobile, refinamento visual ou atualização em tempo real. F07 se limita ao painel obrigatório e à validação integrada. A publicação posterior foi autorizada; envio à Full Cycle continua pendente de autorização. [Coordenação e evidências W4](docs/w4-coordination.md).

F07: **46/46 testes e fluxo funcional completo PASS** na avaliação independente do commit `277fb2360e3d9c4e41cb6bca04f74c0a8cab833b`. Painel mostra os seis números por evento/dono, preserva preços históricos e considera os dois canais. O teste de reinício inicialmente falhou por permissão do arquivo de prova; a correção foi reavaliada, com preservação dos dados e das três contas seed. [Validação local](docs/features/F07/implementation-validation.md) · [Relatório independente](docs/features/F07/reports/20261203T143900-0300-277fb23.md).

**Fechamento aprovado:** nova avaliação independente sobre a main publicada `0f07aae0a0f3074dbd3791c2669ebad17cac0059`, com 46/46 testes, roteiro 1–18 e gate completo exit 0. PRs reais e 117 segundos de sobreposição auditados. [Relatório final](docs/features/F07/reports/20261203T150602-0300-0f07aae.md) · [Registro da publicação](docs/publication/README.md). Os commits posteriores registram documentos/evidências/estado, sem alterar fontes, scripts ou testes avaliados. Nenhum envio à Full Cycle foi realizado.
