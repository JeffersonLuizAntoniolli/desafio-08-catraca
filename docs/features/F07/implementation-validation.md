# F07 — validação local do implementador

Data: 03/12/2026, America/Sao_Paulo. Branch `feature/f07`, base F06 `34c5415b0b56990386b89e2841289b598abff12a`. Somente implementação, testes, avaliação e commits locais autorizados.

## Painel

Gestão do evento mostra seis métricas derivadas dos ingressos, protegidas pelo dono. Consulta SQL única une estado, capacidade e agregados em um snapshot. Confirmados inclui ingressos utilizados; receita usa preço histórico apenas de confirmed. Cancelamento zera vagas e métricas válidas; refunded continua contabilizado. Formatação monetária com centavos inteiros, sem contador duplicado, migration ou dependência nova.

## Desenvolvimento

Os três testes novos falharam antes da implementação pela ausência das métricas. Após implementar, `bash scripts/acceptance.sh F07`: **3 PASS, 0 FAIL**, duração 10,176s. Cobertura: mistura UI/API e alteração de preço, check-in sem dupla contagem, recusados, cancelamento concorrente com 20 leituras do painel e isolamento do dono (404/403/401).

## Validação integrada preparada

`bash scripts/gates.sh --implemented` executa documentação, 46 testes de regressão, provas de reinício e `bash scripts/final-flow.sh`. O fluxo final usa stack exclusiva, porta dinâmica em loopback e volume descartável; percorre cadastro, edição, compra por dois canais, pagamentos com os tempos reais, check-in, cancelamento, duas rodadas de 30 compras para cinco vagas e erros da API. Down/up compara fingerprints de usuários, eventos, ingressos e migrations, sem registrar credenciais. O runner só remove seu próprio ambiente de teste.

Execuções do commit limpo e avaliação independente serão registradas em evidências/relatório próprios. Não se alega inspeção visual: as verificações usam HTTP, HTML e efeitos persistidos.

## Limite obrigatório de entrega

AC07-04 exige os 18 passos na **main final**, incluindo PRs reais mergeados. Esta etapa não autoriza publicação. Portanto, mesmo com fluxo funcional aprovado, o gate completo permanece exit 2; F07 não deve ser marcada completed até a aprovação integral. Main permanece na base W3 para preservar a sequência real dos PRs W4. Nenhum critério foi dispensado.
