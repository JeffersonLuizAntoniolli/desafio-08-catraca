# API de parceiros — contrato fixo do enunciado

Status: implementado em F04 e [aprovado por avaliação independente](features/F04/reports/20261203T135413-0300-d90bbcb.md); integrado localmente com F05 em `integration/w4`. IDs são strings. Chave pública de demonstração local: `catraca-partner-local-only`. Base: `http://localhost:3188`. Nenhuma chave real necessária. Os payloads e a ordem de erros abaixo permanecem os do enunciado.

Toda rota exige `X-Api-Key`. Ausente ou inválida: HTTP 401, `{"error":"unauthorized"}`, antes de processar corpo ou recurso.

## GET /api/partner/events

HTTP 200, array somente de publicados não cancelados, inclusive esgotados com availableSeats=0:

```json
[{"id":"evt_8f2k","name":"Jazz no Porão","startsAt":"2026-12-05T21:00:00-03:00","priceCents":10000,"availableSeats":2}]
```

Data é exemplo do contrato, não seed fixa: os testes geram datas futuras. availableSeats segue R05.

## POST /api/partner/events/{eventId}/purchases

`Content-Type: application/json`

```json
{"buyerEmail":"ana@example.com","cardNumber":"4000000000000001"}
```

HTTP 202 sem aguardar gateway:

```json
{"ticketId":"tkt_51xq","code":"K7Q2M9XA","status":"pending"}
```

Erros **nesta ordem após a chave**, sem criar ingresso:

| Condição | HTTP | Corpo |
|---|---|---|
| JSON/corpo inválido, campo ausente, e-mail malformado ou cartão sem 16 dígitos | 422 | `{"error":"invalid_request"}` |
| Evento ausente, rascunho ou cancelado | 404 | `{"error":"event_not_available"}` |
| Sem vaga | 409 | `{"error":"sold_out"}` |

Cada POST válido compra um ingresso. Não há idempotency-key obrigatória no enunciado; não criar esse recurso. O e-mail da compra API não vincula conta, mas a compra conta em ocupação, painel, cancelamento e check-in como na UI.

## GET /api/partner/tickets/{ticketId}

Consulta ingresso de qualquer canal. HTTP 200:

```json
{"ticketId":"tkt_51xq","code":"K7Q2M9XA","eventId":"evt_8f2k","status":"confirmed","checkedIn":false}
```

Ausente: HTTP 404, `{"error":"ticket_not_found"}`.

| API status | Rótulo UI |
|---|---|
| pending | pendente |
| confirmed | confirmado |
| declined | recusado |
| cancelled | cancelado |
| refunded | estornado |

checkedIn é booleano separado. O cartão completo não deve constar em resposta, banco ou evidências.
