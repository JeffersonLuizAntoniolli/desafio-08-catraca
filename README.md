# Desafio 8 — Catraca

**Etapas 1–3: ambiente e planejamento. O produto ainda não foi implementado e não está pronto para entrega.** Nenhuma publicação ou submissão autorizada nesta etapa.

Enunciado: [Catraca: do brief ao produto em modo agente — Full Cycle](https://plataforma.fullcycle.com.br/courses/a091b0fe-a5c6-4287-a3d3-1ec61defcfd3/420/224/266/conteudos?projeto=70&fase=311). Projeto começa do zero, sem repositório-base.

## Como rodar

Pré-requisitos: Git, Docker com Compose e shell bash em Linux/macOS. No Windows, usar WSL Ubuntu com integração do Docker Desktop. Node 24 e PostgreSQL 17 executam em containers; não é preciso instalar dependências Node no host nem criar `.env`.

Na raiz do projeto, pelo WSL:

```bash
bash scripts/up.sh
bash scripts/gates.sh --planning
bash scripts/down.sh
```

O comando de subida atual inicia banco e health server; **não cria contas, não carrega seed de produto e não oferece telas ou vendas**. A seed idempotente será implementada em F01; o worker em F03. O volume do banco é preservado no down. Nenhum serviço dos demais desafios é alterado.

`bash scripts/gates.sh` é o futuro gate de entrega. Hoje retorna exit 2 intencionalmente: features e testes de aceite ainda não existem. O gate `--planning` somente valida rastreabilidade, arquivos e sintaxe, não aprova negócio.

## Endereços

- Atual: `http://localhost:3188/health` — saúde HTTP + consulta ao PostgreSQL, com `productReady: false`.
- Futuros `$WEB` e `$API`: `http://localhost:3188`, mesma origem. Raiz e rotas de negócio retornam 404 `not_implemented` nesta fase.
- Banco apenas na rede Docker, sem porta no host. Opcional: `CATRACA_PORT` em `.env` altera a porta local; `.env.example` documenta valores públicos de demonstração. `.env` permanece ignorado.

## Credenciais

**Planejadas; nenhuma conta ou chave de parceiro está ativa ainda.** Estes são dados fictícios públicos do MVP local, não segredos reais.

| Papel | Login futuro | Senha local futura |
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
| F01 Identidade | [Spec](docs/features/F01/spec.md) | [Plano](docs/features/F01/plan.md) | [Contrato](docs/features/F01/contract.md) | Pendente |
| F02 Eventos | [Spec](docs/features/F02/spec.md) | [Plano](docs/features/F02/plan.md) | [Contrato](docs/features/F02/contract.md) | Pendente |
| F03 Compra/pagamento | [Spec](docs/features/F03/spec.md) | [Plano](docs/features/F03/plan.md) | [Contrato](docs/features/F03/contract.md) | Pendente |
| F04 API de parceiros | [Spec](docs/features/F04/spec.md) | [Plano](docs/features/F04/plan.md) | [Contrato](docs/features/F04/contract.md) | Pendente |
| F05 Check-in | [Spec](docs/features/F05/spec.md) | [Plano](docs/features/F05/plan.md) | [Contrato](docs/features/F05/contract.md) | Pendente |
| F06 Cancelamento | [Spec](docs/features/F06/spec.md) | [Plano](docs/features/F06/plan.md) | [Contrato](docs/features/F06/contract.md) | Pendente |
| F07 Painel/integração | [Spec](docs/features/F07/spec.md) | [Plano](docs/features/F07/plan.md) | [Contrato](docs/features/F07/contract.md) | Pendente |

PRs da wave paralela: **ainda não existem**. A entrega exige links de F04/F05 mergeados e commits temporalmente sobrepostos; serão criados somente após autorização para publicação. Não há relatórios de features, portanto `latestEvaluation` está null no estado.

## Decisões

Node 24 + Express e HTML renderizado no servidor para uma interface funcional simples. PostgreSQL oferece transações e bloqueio por evento para impedir excesso de vendas; Compose reúne os processos. A [arquitetura](docs/architecture.md) detalha e referencia as decisões.

R07 será garantida pelo mesmo protocolo de lock em compra, edição de lotação, pagamento e cancelamento. Pagamento assíncrono será um job persistido junto ao ingresso, processado por worker com atrasos simulados do enunciado. Avaliação será feita por um agente novo sem contexto do implementador, com relatórios imutáveis e evidências por item. **São planos, não funcionalidades já validadas.**

Não incluir deploy, pagamento real, notificações, app mobile, refinamento visual ou atualização em tempo real. O próximo passo, após autorização, é W1/F01.
