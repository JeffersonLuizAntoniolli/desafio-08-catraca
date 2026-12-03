# Waves e integração

W0 preparada; F01–F06 aprovadas por avaliação independente. W4 implementada por agentes em paralelo, reunida em `integration/w4`; [coordenação e evidências](w4-coordination.md). W5/F06 concluída localmente em `feature/f06` sobre a integração W4, com [avaliação independente](features/F06/reports/20261203T141504-0300-f02c0c8.md) e regressão; W6/F07 implementada na feature/f07, painel e fluxo local validados independentemente; fechamento AC07-04 aprovado por avaliação independente da main publicada (46 testes, 18 passos, gate exit 0). PRs reais autorizados em 03/12/2026 e integrados preservando as datas originais.

| Wave | Trabalho | Pré-condição | Critério de saída |
|---|---|---|---|
| W0 | Ambiente, PRD, sete specs/planos/contratos, estado e AGENTS | Enunciado conferido | Saúde Docker/DB validada e rastreabilidade documental íntegra; aprovação do usuário para implementar. |
| W1 | F01 Identidade | W0 | Contrato F01 aprovado por avaliador separado. |
| W2 | F02 Eventos | F01 | Contrato F02 aprovado; extensão de ocupação explicitamente reservada a F03. |
| W3 | F03 Compra/pagamento | F01/F02 | Reserva concorrente, modelo de ticket, jobs, worker e UI de compra aprovados. |
| W4 | **F04 API + F05 Check-in, em paralelo** | F02/F03 aprovadas e interfaces congeladas | Ambas aprovadas; duas branches com trabalho temporalmente sobreposto e PRs integrados quando publicação autorizada. |
| W5 | F06 Cancelamento | F02–F05 | Cancelamento e retornos tardios aprovados. |
| W6 | F07 Painel + validação final | F02–F06 | Painel e fluxo completo aprovados na main integrada. |

## Preparação da wave paralela

Somente quando autorizada a implementação: iniciar dois agentes implementadores em contextos separados e worktrees `feature/f04` e `feature/f05`, partindo do mesmo commit da W3. O agente principal coordena os contratos e não modifica simultaneamente os arquivos dos implementadores. Cada feature será avaliada por outro contexto novo, nunca pelo próprio implementador.

F03 já entrega os campos code/status/checked_in_at e o serviço de compra. F04 possui adaptador de parceiros e seus testes; F05 possui check-in e seus testes. Registrar os arquivos compartilhados antes da wave (registro de rotas, testes globais e package.json) e integrar mudanças nesses arquivos de forma sequencial. Resolver conflitos reais sem descartar testes de outra feature.

Cada branch precisa de **ao menos dois commits reais**: um de progresso inicial (por exemplo contratos/testes da feature) e outro com sua implementação verificada. O primeiro commit de cada PR deve ser anterior ao último commit do outro. Os dois agentes trabalham durante um intervalo sobreposto. Não forjar datas, não reconstruir história sequencial para simular paralelismo e não usar commits vazios como prova. Guardar os hashes e horários no estado/evidência da wave.

## Limite atual de publicação

Publicação autorizada em 03/12/2026. A base W3 foi publicada primeiro; F04/F05 originaram PRs reais contra main e foram integradas via GitHub. Branches, commits e datas originais preservados; validar o conjunto após as integrações finais. **Não antecipar os commits da wave na main publicada**, pois os PRs precisam conter as mudanças reais.

Se ainda não houver autorização para publicar ao fim da W4, validar a união numa branch local `integration/w4`, preservando a main na base e as duas branches. Dependências posteriores podem aguardar ou usar a integração local, desde que se mantenha o histórico original necessário aos PRs. A entrega só estará completa quando os PRs reais estiverem mergeados e seus links no README.

## Aprovação e regressão

Cada feature avança somente com seu último relatório integralmente PASS. Depois de cada integração, executar gates e testes dos consumidores já existentes. Mudança posterior que altere comportamento exige nova avaliação/regressão afetada, sem editar relatório antigo. Após último merge, executar os 18 passos do avaliador em clone limpo da main; a aprovação isolada não substitui essa validação.
