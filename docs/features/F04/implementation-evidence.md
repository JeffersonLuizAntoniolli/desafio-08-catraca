# F04 — evidência do implementador

Data: 03/12/2026 (America/Sao_Paulo). Branch local `feature/f04`, base W3 `08145fa720091b279159dcfee21bd9dcff0e6bfa`. Este registro documenta implementação e testes, não é avaliação independente nem aprovação da feature.

## Histórico real

Primeiro commit: `3cfc8548b175aff030c6702438ddc11335702307`, 2026-12-03T13:45:05-03:00. Inclui os seis testes iniciais, comando de aceite e estado `in_progress`. Autoria local Jefferson Luiz Antoniolli <jefferson@localhost> aplicada por `git -c`, sem configuração persistente. Implementação produzida depois deste commit, enquanto F05 trabalhava em outra branch/worktree da mesma base. Hash/horário final são os do commit que contém este registro; o coordenador consolida a prova da wave e a avaliação testa esse commit identificado.

## Testes antes da implementação

`bash scripts/acceptance.sh F04` em `catraca08-acceptance-f04-801`: exit 1, seis testes falharam em 832,041 ms por ausência das rotas (404 no lugar de 401/200/202; nenhuma reserva API). A stack foi removida pelo trap.

## Testes após implementação

Primeiro aceite isolado, `catraca08-acceptance-f04-1321`: exit 0, seis testes passaram em 10.276,421 ms. As duas rodadas exigidas retornaram cada uma 5 respostas 202 e 25 respostas 409 sold_out, cinco confirmados e zero vagas, em 3.173 ms e 3.051 ms desde o início da carga. A stack foi removida.

Regressão `bash scripts/acceptance.sh all`, stack `catraca08-acceptance-f04-1748`: exit 0. F01 11/11 (2.106,667 ms), F02 10/10 (1.377,525 ms), F03 8/8 (37.045,453 ms), F04 6/6 (10.405,254 ms), total 35 testes sem falhas. Reinícios F01 (seed/sessão preservadas) e F03 (worker parado/job persistido, retomada e confirmação única) também passaram. Gateway F03: 0001 3,031s; 0002 3,030s; 0003 35,009s; 0004 35,008s; outro final 3,023s. F04 novamente confirmou as rodadas em 3.199 ms e 3.062 ms. Stack removida; saída local em `test-results/f04-regression.log` (ignorada pelo Git).

Aceite F04 final após ampliar as combinações de erro para evento cancelado já lotado, campos ausentes e chave ausente/corpo válido: `catraca08-acceptance-f04-2690`, exit 0, 6/6 em 10.472,041 ms; rodadas 3.186 ms e 3.156 ms. Stack removida. `node scripts/check-planning.mjs` passou com sete features, 26 critérios, 13 regras, 17 dependências/CF e 195 links, incluindo sintaxe de todos os módulos; `git diff --check` limpo. O gate global de entrega segue bloqueado por features/avaliações/PRs pendentes; não foi alterado para sucesso artificial.

| Critério | Evidência automatizada |
|---|---|
| AC04-01 / CF04 | Publicação feita pelo formulário HTTP do organizador; GET API filtra rascunho/cancelado, inclui esgotado, expõe exatamente os campos e tipos previstos. Compra recusada ocupa a única vaga enquanto pending e a libera após worker; vitrine HTTP acompanha 0 → 1. |
| AC04-02 | POST responde em menos de 1,5s com status pending e payload exato. GET lê compra API e compra UI, com checkedIn booleano independente. E-mail igual ao participante não vincula conta nem permite leitura em Meus ingressos. Canal/preço/identidade enviados pelo parceiro não sobrescrevem o domínio. Banco não contém número completo. |
| AC04-03 | Ausência/chave incorreta precede corpo malformado/grande e recurso; 422 precede 404/409, e 404 precede esgotamento de cancelado. JSON inválido, campos ausentes, e-mail/cartão inválidos, tipo de corpo errado, IDs inválidos/ausentes, rascunho, cancelado, esgotado e ingresso inexistente. Contagens de tickets/jobs iguais antes/depois dos erros. |
| AC04-04 | Duas rodadas de 30 POSTs para eventos distintos de cinco vagas com final 0001, exatamente 5×202 + 25×409; cinco códigos únicos, cinco confirmed em até dez segundos e zero vagas. |
| CF05 | UI e API usam purchaseTicket; teste misto reserva uma compra por canal e disputa as três vagas restantes com 30 requisições simultâneas. Exatamente três reservas e 27 recusas; banco contém ambos os canais, cinco ingressos no total; API/vitrine mostram zero vagas. |

## Limites e ponto de parada

Evento cancelado, checked_in_at e status cancelled/refunded são fixtures SQL explicitamente identificadas: esta branch não comprova as operações futuras de F05/F06. Os fluxos comuns de criar, publicar e comprar são HTTP reais e o worker usa os tempos normais de F03. Nenhum schema/serviço de F02/F03 foi alterado. Somente testes descartáveis via compose.test.yaml, sem portas ou volume persistente, sem tocar o projeto produto catraca08. Sem push, remoto, PR, merge ou publicação.

Estado final requerido: `awaiting_evaluation`, latestEvaluation null; avaliação independente e integração W4 pendentes. Este registro não substitui relatório do avaliador.
