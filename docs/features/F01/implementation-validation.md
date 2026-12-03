# F01 — validação do implementador

Data: 02/12/2026, America/Sao_Paulo. Esta nota não substitui avaliação independente.

## Antes da implementação

O scaffold W0 retornou 404 em /register e /login. Os seis testes HTTP iniciais falharam por ausência dos formulários/funcionalidades (0 PASS, 6 FAIL). A base com planejamento/harness/testes iniciais foi registrada em 62bfec5; a implementação começou na branch feature/f01.

## Depois da implementação

`bash scripts/acceptance.sh F01` criou PostgreSQL descartável e web sem portas publicadas, aplicou migrations/seed, executou 11 testes com 11 PASS / 0 FAIL, reiniciou o web e comprovou preservação de usuários, hashes de senha e sessão autenticada. Ao terminar, removeu os containers e a rede de testes; nenhum dado do ambiente principal foi usado.

Cobertura: cadastro e formulários HTML, campos inválidos/duplicados, login/logout/revogação, três contas de seed, bloqueio de role público, namespace de organizador por quatro métodos HTTP, CSRF/origem, cookies e rotação de sessão, cadastro concorrente, escape HTML, repetição da seed preservando senha alterada, scrypt/salts e expiração. A senha alterada no teste foi restaurada no banco descartável antes da prova de reinício.

F02 não foi implementada: não há tabelas, listagem ou criação de eventos. A F01 protege o prefixo /organizer; autorização de propriedade de evento será exercitada com F02.

## Avaliação independente posterior

Um avaliador em contexto novo verificou o commit 5368403802178d04b8cc44718a6df30670d00a1b em worktree limpo e aprovou AC01-01/02/03 no [relatório](reports/20261202T222107-5368403.md). O estado foi atualizado com base nessa avaliação, não nesta nota do implementador. O gate completo executou os testes atuais e retornou 2 pelo escopo restante, como esperado; continua bloqueado pelas features restantes e pelos PRs futuros.
