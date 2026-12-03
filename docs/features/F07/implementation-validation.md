# F07 — validação local do implementador

Data: 03/12/2026, America/Sao_Paulo. Branch `feature/f07`, base F06 `34c5415b0b56990386b89e2841289b598abff12a`. Somente implementação, testes, avaliação e commits locais autorizados.

## Painel

Gestão do evento mostra seis métricas derivadas dos ingressos, protegidas pelo dono. Consulta SQL única une estado, capacidade e agregados em um snapshot. Confirmados inclui ingressos utilizados; receita usa preço histórico apenas de confirmed. Cancelamento zera vagas e métricas válidas; refunded continua contabilizado. Formatação monetária com centavos inteiros, sem contador duplicado, migration ou dependência nova.

## Desenvolvimento

Os três testes novos falharam antes da implementação pela ausência das métricas. Após implementar, `bash scripts/acceptance.sh F07`: **3 PASS, 0 FAIL**, duração 10,176s. Cobertura: mistura UI/API e alteração de preço, check-in sem dupla contagem, recusados, cancelamento concorrente com 20 leituras do painel e isolamento do dono (404/403/401).

## Validação integrada preparada

`bash scripts/gates.sh --implemented` executa documentação, 46 testes de regressão, provas de reinício e `bash scripts/final-flow.sh`. O fluxo final usa stack exclusiva, porta dinâmica em loopback e volume descartável; percorre cadastro, edição, compra por dois canais, pagamentos com os tempos reais, check-in, cancelamento, duas rodadas de 30 compras para cinco vagas e erros da API. Down/up compara fingerprints de usuários, eventos, ingressos e migrations, sem registrar credenciais. O runner só remove seu próprio ambiente de teste.

No clone limpo do commit `8225e278f702b7dadb1e9ceef5f7db2e88aad1ea`, os **46/46 testes passaram**, incluindo as provas de reinício de sessão/seed e recuperação de jobs. O fluxo final passou nas ações 2–16, mas a comparação do passo 17 falhou: `docker compose cp` restaurou o arquivo de fingerprints com dono root e modo 0600, impedindo o processo node de lê-lo. [Log original preservado](evidence/gates-8225e27.log). A linha final GATE_EXIT desse log ficou vazia por expansão no wrapper Windows/WSL; não é usada como comprovação de exit code. O erro EACCES e a ausência do encerramento de sucesso comprovam a falha.

Correção em `277fb2360e3d9c4e41cb6bca04f74c0a8cab833b`: somente o runner muda, ajustando o dono do arquivo de prova após a cópia. Não há alteração do código do produto, das asserções ou dos critérios. Nova execução em clone limpo desse hash: **fluxo funcional PASS, exit 0**, incluindo down/up e comparação dos fingerprints. [Log corrigido](evidence/final-flow-277fb23.log). Compra UI confirmou em 3.119ms; após mais de 45s a recusa lenta liberou a vaga; painel somou R$350 e preservou confirmados após check-in. Cancelamento refletiu estados terminais em 25ms, sem reativação após 45s. Duas rodadas de carga: 5 HTTP 202 + 25 HTTP 409 cada, confirmados em 3.202ms e 3.088ms. Down removeu containers e publicação de porta; nova subida preservou IDs, senhas, eventos, ingressos e migrations, com login das três contas seed. A stack/volume temporários foram removidos ao fim. Reavaliação independente do mesmo hash também executou gate completo: 46/46 testes e fluxo funcional/down/up PASS; exit 2 real exclusivamente pelo fechamento formal de main/PRs. Relatórios independentes são preservados separadamente. Não se alega inspeção visual: as verificações usam HTTP, HTML e efeitos persistidos.

## Limite obrigatório de entrega

AC07-04 exige os 18 passos na **main final**, incluindo PRs reais mergeados. Esta etapa não autoriza publicação. Portanto, mesmo com fluxo funcional aprovado, o gate completo permanece exit 2; F07 não deve ser marcada completed até a aprovação integral. Main permanece na base W3 para preservar a sequência real dos PRs W4. Nenhum critério foi dispensado.
