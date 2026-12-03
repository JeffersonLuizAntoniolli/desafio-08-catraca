# Desafio 8 — Catraca

**F01 e W2/F02 implementadas e aprovadas por avaliação independente: identidade, eventos e vitrine. F03–F07 ainda pendentes; o produto completo não está pronto para entrega.** Nenhuma publicação ou submissão autorizada nesta etapa. Veredito independente e status em [project-state.json](project-state.json).

Enunciado: [Catraca: do brief ao produto em modo agente — Full Cycle](https://plataforma.fullcycle.com.br/courses/a091b0fe-a5c6-4287-a3d3-1ec61defcfd3/420/224/266/conteudos?projeto=70&fase=311). Projeto começa do zero, sem repositório-base.

## Como rodar

Pré-requisitos: Git, Docker com Compose e shell bash em Linux/macOS. No Windows, usar WSL Ubuntu com integração do Docker Desktop. Node 24 e PostgreSQL 17 executam em containers; não é preciso instalar dependências Node no host nem criar `.env`.

Na raiz do projeto, pelo WSL:

```bash
bash scripts/up.sh
bash scripts/gates.sh --implemented
bash scripts/down.sh
```

O comando de subida inicia banco/web, aplica migrations e seed idempotentes antes de aceitar HTTP. A F01 oferece identidade/acesso; a F02 permite criar, editar e publicar eventos e consultar a vitrine pública. **Não há ingressos, vendas, cancelamento, check-in, painel ou worker ainda**. O volume do banco é preservado no down. Nenhum serviço dos demais desafios é alterado.

`bash scripts/gates.sh --implemented` valida documentos e roda a aceitação conjunta. `bash scripts/acceptance.sh all` executa 11 testes da F01, a prova de reinício e 10 testes da F02, em stack descartável sem portas publicadas e com banco separado em memória. Também é possível selecionar apenas `F01` ou `F02`. Os testes não modificam contas/eventos do ambiente local. O container/banco de teste é encerrado ao sair.

`bash scripts/gates.sh` executa as verificações atuais e retorna exit 2 intencionalmente: F03–F07, fluxo final e PRs ainda faltam. `--planning` valida somente documentos e sintaxe. Nenhum desses resultados declara o desafio inteiro aprovado.

## Endereços

- Produto local: `http://localhost:3188` — vitrine pública de eventos publicados. Cadastro em `/register`, login em `/login`, conta em `/account` e área protegida em `/organizer`.
- Eventos próprios/criação em `/organizer/events`; gestão/edição em `/organizer/events/:id`; publicação por formulário nessa mesma página. Datas exibidas e digitadas em UTC; preço em reais, armazenado em centavos.
- `/health`: saúde HTTP + consulta ao PostgreSQL, com `phase: F02` e `productReady: false`.
- Futuro `$API`: mesma origem. API de parceiros e compras continuam 404 `not_implemented`; guarda de `/organizer` rejeita visitante (401) e participante (403). Outro organizador recebe 404 genérico para evento alheio.
- Banco apenas na rede Docker, sem porta no host. Opcional: `CATRACA_PORT` em `.env` altera a porta local; `.env.example` documenta valores públicos de demonstração. `.env` permanece ignorado.

## Credenciais

**Contas ativas após a subida.** Dados fictícios públicos do MVP local, não segredos reais. Seed repetida preserva IDs, papéis e senhas existentes; não sobrescreve contas.

| Papel | Login | Senha local |
|---|---|---|
| Organizador A | organizador.a@example.test | Catraca-A-local-2026! |
| Organizador B | organizador.b@example.test | Catraca-B-local-2026! |
| Participante | participante@example.test | Catraca-P-local-2026! |

Chave de parceiro futura: `catraca-partner-local-only` em `X-Api-Key`. Somente F04 ativará autenticação da API. Credenciais do banco no Compose são públicas e restritas ao ambiente local. Não há chave de IA ou gateway de pagamento real.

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
| F03 Compra/pagamento | [Spec](docs/features/F03/spec.md) | [Plano](docs/features/F03/plan.md) | [Contrato](docs/features/F03/contract.md) | Pendente |
| F04 API de parceiros | [Spec](docs/features/F04/spec.md) | [Plano](docs/features/F04/plan.md) | [Contrato](docs/features/F04/contract.md) | Pendente |
| F05 Check-in | [Spec](docs/features/F05/spec.md) | [Plano](docs/features/F05/plan.md) | [Contrato](docs/features/F05/contract.md) | Pendente |
| F06 Cancelamento | [Spec](docs/features/F06/spec.md) | [Plano](docs/features/F06/plan.md) | [Contrato](docs/features/F06/contract.md) | Pendente |
| F07 Painel/integração | [Spec](docs/features/F07/spec.md) | [Plano](docs/features/F07/plan.md) | [Contrato](docs/features/F07/contract.md) | Pendente |

PRs da wave paralela: **ainda não existem**. A entrega exige links de F04/F05 mergeados e commits temporalmente sobrepostos; serão criados somente após autorização para publicação. Relatórios existentes e o mais recente de cada feature são apontados no arquivo de estado; null significa que a avaliação ainda não foi registrada.

## Decisões

Node 24 + Express e HTML renderizado no servidor para uma interface funcional simples. PostgreSQL oferece transações e bloqueio por evento para impedir excesso de vendas; Compose reúne os processos. A [arquitetura](docs/architecture.md) detalha e referencia as decisões.

R07 será garantida pelo mesmo protocolo de lock em compra, edição de lotação, pagamento e cancelamento. Pagamento assíncrono será um job persistido junto ao ingresso, processado por worker com atrasos simulados do enunciado. Avaliação será feita por um agente novo sem contexto do implementador, com relatórios imutáveis e evidências por item. **São planos, não funcionalidades já validadas.**

F01: senhas scrypt com salt, e-mail normalizado/único, cadastro público restrito a participante, sessão persistida com token aleatório (hash no banco), cookies HttpOnly/SameSite=Lax, rotação no login, revogação no logout, expiração e CSRF. Senha de cadastro: 8–128 caracteres. [Detalhes e limites](docs/features/F01/spec.md).

Avaliação independente do código `5368403802178d04b8cc44718a6df30670d00a1b`: 11 testes e prova de reinício aprovados em worktree limpo, mais cadastro/login/logout pela UI e verificação HTTP/SQL independente. Os três itens AC01-01/02/03 receberam PASS. Relatório identifica agente Codex/GPT-6, família declarada pelo ambiente; a variante exata não foi exposta. O relatório é preservado sem edição após seu commit.

F02: todo evento nasce rascunho e pertence à sessão do organizador; só publicado aparece na vitrine. Validações de campos e datas funcionam em criação e edição. Edição/publicação usam lock transacional da linha; o teste observa a espera real no PostgreSQL. A redução de lotação abaixo das vagas ocupadas **continua pendente de F03**, junto dos ingressos. O teste de estado cancelado usa fixture SQL explícita, sem implementar cancelamento.

Avaliação independente F02 do commit `720680967427b900d6e124d5d19df28168efb92a`: 21 testes e reinício PASS, mais evidência independente de 44 respostas HTTP/HTML e 26 registros SQL. Os quatro AC e CF01 foram aprovados. A checagem visual confirmou login/formulário; criação/edição/publicação completas no navegador não foram concluídas por limitação CUA no campo de data. O relatório registra essa limitação e fundamenta a aprovação nos efeitos HTTP/HTML/SQL verificáveis, não em um fluxo visual integral.

Não incluir deploy, pagamento real, notificações, app mobile, refinamento visual ou atualização em tempo real. O próximo passo, após aprovação independente da F02 e autorização do usuário, é W3/F03.
