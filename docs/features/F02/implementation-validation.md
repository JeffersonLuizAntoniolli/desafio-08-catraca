# F02 — validação do implementador

Data: 02/12/2026, America/Sao_Paulo. Esta nota não substitui avaliação independente.

Base: main local 82559e1, F01 aprovada. Branch feature/f02. Os nove testes iniciais da F02 falharam contra a implementação anterior (0 PASS / 9 FAIL), por ausência das rotas/tabela de eventos.

Após implementação, `bash scripts/acceptance.sh all` aprovou os 11 testes da F01, a prova extra de reinício e os nove testes iniciais da F02. Em seguida foi incluída a comprovação de bloqueio transacional: `bash scripts/acceptance.sh F02` aprovou 10/10 testes. Ela segura o lock da linha em outra conexão, observa wait_event_type=Lock e só então libera edição/publicação.

Cobertura F02: criação sempre em rascunho/dono da sessão; campos inválidos sem escrita (incluindo datas inexistentes); edição válida com URL estável; publicação/vitrine; isolamento A/B por listagem e URL; participante/visitante negados por métodos HTTP; CSRF; UUID inválido; escape de texto; exclusão de cancelled com fixture SQL explícita; confirmação de que compras/API não existem.

Os testes usam PostgreSQL descartável em tmpfs e stack própria sem portas públicas; encerramento remove containers/rede e não toca no banco local. O teste F01 de idempotência das migrations passou a comparar o conjunto antes/depois, para admitir a migration 002 sem perder a verificação de repetibilidade.

Limites: sem ingressos não há verificação de ocupação R03, reservada a F03. Não há operação de cancelamento, check-in, painel nem API de parceiros. Modelo inclui cancelled somente para a política de disponibilidade e evolução prevista. Datas da UI são UTC e preço é armazenado em centavos.

A avaliação independente do commit 720680967427b900d6e124d5d19df28168efb92a aprovou os quatro AC e CF01 no [relatório](reports/20261202T223500-7206809.md), com regressão de 21 testes, reinício e evidências HTTP/HTML/SQL. O fluxo browser integral ficou limitado pela ferramenta de preenchimento de data; a aprovação não afirma execução visual completa. O gate completo também executou os testes e retornou 2 pelo escopo restante, como esperado. Estado e relatório integrados somente localmente. F03 não está autorizada.
