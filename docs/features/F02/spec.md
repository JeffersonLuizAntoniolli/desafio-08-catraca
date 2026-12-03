# F02 — Eventos e vitrine: especificação

Status: implementado na branch feature/f02. Veredito independente em [project-state.json](../../../project-state.json). [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F01.
Provê: Evento com proprietário, estado e preço; listagem pública; URL de gestão; bloqueio transacional do evento.
Wave: W2. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Tabela events com owner_id e estado draft/published/cancelled. Datas em timestamptz; preço inteiro em centavos. Toda consulta privada filtra proprietário; responder sem dados do evento quando não autorizado. Mutações adquirem lock da linha do evento, inclusive ajuste de lotação, para compartilhar a regra de concorrência com F03. Estado cancelled é previsto no schema, sem implementar cancelamento nesta feature.

Implementado: GET/POST `/organizer/events`, GET/POST `/organizer/events/:id` e POST `/organizer/events/:id/publish`; vitrine GET `/`. Criação força owner_id da sessão e state=draft; campos enviados para forjar dono/estado não são utilizados. B recebe 404 genérico para evento de A; participante/visitante recebem 403/401 pela guarda F01. POST exige CSRF. Publicar repetidamente é inócuo.

Datas do formulário são explicitamente UTC, verificadas por formato e calendário real antes da comparação com o relógio, inclusive na edição sob lock. Nome até 200 caracteres, local até 300, lotação de 1 a 2147483647, preço de R$0,01 a R$21474836,47; estes tetos correspondem ao armazenamento integer. Preço é convertido de string decimal (ponto ou vírgula, até duas casas) para centavos sem arredondar entrada inválida. Textos são escapados na interface.

A listagem pública seleciona somente published; cancelled não vende/lista por política de estado, mas não existe operação de cancelamento nem compra nesta wave. A vitrine mostra **lotação**, não vagas disponíveis ainda. R03 (redução abaixo da ocupação) permanece pendente da F03: não existem tickets para contar. Edição/publicação já usam lock da linha do evento, provado por teste de bloqueio SQL.

A URL de gestão concentra os dados e formulários; check-in/cancelamento/painel serão adicionados nessa mesma página em F05/F06/F07, sem botões falsos agora. Schema e consultas excluem cancelled da vitrine; um teste usa fixture SQL explícita para verificar esse estado futuro sem implementar F06.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC02-01, AC02-02, AC02-03, AC02-04.
Cross-feature sob responsabilidade: CF01.
