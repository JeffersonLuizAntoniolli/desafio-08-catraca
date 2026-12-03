# F05 — evidência do implementador

Data: 03/12/2026, America/Sao_Paulo. Branch local `feature/f05`, base W3 `08145fa720091b279159dcfee21bd9dcff0e6bfa`. Este registro descreve os testes do implementador; não é relatório de avaliação independente nem aprovação da feature.

## Progresso real e escopo

Primeiro commit: `c2d24dc982c7be447c8447e8f82afa9dea297b85`, em `2026-12-03T13:44:21-03:00`, contendo testes HTTP e a interface de aceite F05 antes da implementação. O primeiro commit real da branch paralela F04 informado pela coordenação é `3cfc8548b175aff030c6702438ddc11335702307`, em `2026-12-03T13:45:05-03:00`, anterior ao commit de implementação F05. As branches permanecem locais; nenhum push, remoto ou PR foi criado.

Implementação: `src/services/check-in.mjs` e formulário/rota em `src/http/events.mjs`. Usa o schema F03 existente e locks na ordem evento → ingresso. Não altera `app.mjs`, migrations, serviços existentes de compra/pagamento nem configura autoria persistente. O último commit desta branch contém o código verificado e este registro; o avaliador deve registrar seu hash exato separadamente.

## Comandos e resultados observados

Executados pelo WSL Ubuntu na raiz desta worktree, com Docker Compose e `compose.test.yaml`, stacks descartáveis sem porta publicada ou volume persistente:

| Execução | Resultado observado |
|---|---|
| `bash scripts/acceptance.sh F05`, antes da implementação | Exit 1 esperado; 0/3, 6,949s. Falhas por formulário/rota inexistentes e CSRF ainda ausente na rota. Stack `catraca08-acceptance-621` removida ao finalizar. |
| `bash scripts/acceptance.sh all`, com implementação | Exit 0; F01 11/11 (2,077s), F02 10/10 (1,544s), F03 8/8 (37,054s), F05 3/3 (10,221s). Reinício da sessão/seed F01 e recuperação de job F03 após reinício web/worker passaram. Stack `catraca08-acceptance-981` removida ao finalizar. |
| `node scripts/check-planning.mjs` | Verificação documental e sintaxe passaram; não constitui aceite funcional. |
| `git diff --check` | Sem erros de whitespace. |

F03 confirmou tempos observados do gateway: 0001=3,054s, 0002=3,053s, 0003=35,032s, 0004=35,031s, outro=3,046s. Nenhum cartão completo foi registrado.

F05 verificou mensagens literais e precedência R10 (AC05-01/CF07), código de outro evento, repetição e concorrência (AC05-02/CF08), além de owner, papel, sessão e CSRF (AC05-03/CF06). As 30 requisições concorrentes resultaram em uma Entrada liberada e 29 Ingresso já utilizado; o ingresso continuou confirmed, com o mesmo preço, ocupação 1 e timestamp inalterado na repetição.

## Limites e próxima etapa

O estado permanece `awaiting_evaluation`, sem relatório independente. A evidência de UI é HTML HTTP com assertions; não foi realizada inspeção visual de navegador nesta implementação. Os estados cancelled/refunded usados para precedência foram preparados por fixture SQL declarada: F06 não foi implementada. A API F04 está ausente nesta branch e será testada pela coordenação na integração local. Fluxo completo, painel, cancelamento real, PRs e entrega final continuam pendentes.
