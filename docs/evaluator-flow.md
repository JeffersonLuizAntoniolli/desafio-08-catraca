# Fluxo obrigatório do avaliador

Fonte: enunciado Full Cycle, fase 311. Execução local disponível em `bash scripts/final-flow.sh`; resultados devem constar do relatório com hash. Esta lista não é evidência de execução. Publicação autorizada: o passo 18 é verificado por scripts/delivery-gate.sh contra o GitHub e o histórico Git; nova avaliação independente executa o roteiro na main. Não reduzir os atrasos padrão durante este aceite. Cada passo terá log/assertions e, para os fluxos visuais, evidência da interface.

Variáveis para execução manual: WEB e API `http://localhost:3188`; KEY conforme README; A/B/participante da seed. Datas no mês seguinte. IDs capturados das respostas, nunca fixos.

| Passo | Ação | Resultado obrigatório |
|---|---|---|
| 1 | Clone em pasta vazia, comando de subida do README | Produto acessível e seed pronta sem outro passo. |
| 2 | A cria E1, lotação 2 e R$100, sem publicar; consultar vitrine deslogado e GET eventos API | E1 ausente de ambos. |
| 3 | A tenta evento com data de ontem | Rejeitado. |
| 4 | Publicar E1 e consultar ambos os canais | E1 visível, availableSeats 2, priceCents 10000. |
| 5 | Cadastrar participante novo pela UI e comprar E1 com 0001 | Meus ingressos mostra evento/código/pending e, até 5s, confirmed; guardar C1. |
| 6 | API compra E1 com 0004 (T2/C2) | 202 pending, vagas zero antes do retorno lento. |
| 7 | Antes de 30s da compra T2, tentar nova compra API 0001 e UI | API 409 sold_out; UI Ingressos esgotados. |
| 8 | Após 45s de T2, consultar; comprar outro 0001 (T3) | T2 declined, uma vaga; T3 confirmed em até 5s. |
| 9 | Reduzir E1 para 1, depois aumentar para 3 e preço R$150; comprar T4 0001 | Redução rejeitada; aumento aceito; painel 3 confirmados, 0 pendentes/check-ins/vagas, R$350 receita, 0 estornados. |
| 10 | Check-in C1, repetir C1, C2 e ZZZZZZZZ | Entrada liberada; Ingresso já utilizado; Ingresso não confirmado; Ingresso inválido para este evento. Painel check-ins 1; guardar URL de gestão. |
| 11 | B abre lista/URL de E1; participante da seed e visitante abrem URL. B cria/publica E2 (1 vaga/R$20), compra 0001 e obtém C3; A testa C3 em E1 | Sem qualquer dado de E1 aos não donos; C3 resulta Ingresso inválido para este evento. |
| 12 | A publica E3 (5 vagas/R$50), compra T5 0003 e T6 0001; esperar T6 confirmado e cancelar antes de 30s de T5 | Cancelamento aceito enquanto T5 ainda pending. |
| 13 | Consultar E3 e tickets e tentar comprar/editar | E3 fora de UI/API; compra 404 event_not_available; até 10s, T6 refunded e T5 cancelled; edição bloqueada. |
| 14 | Após 45s de T5, consultar; tentar check-in C6 e painel | T5 continua cancelled; Evento cancelado; painel 0 confirmados/pendentes/check-ins/vagas/receita e 1 estornado. |
| 15 | E4 novo (5 vagas/R$10), disparar 30 compras 0001 simultâneas; repetir em E5 novo | Cada rodada exatamente 5 HTTP 202 e 25 HTTP 409; em até 10s, painel 5 confirmados e 0 vagas. |
| 16 | Nas 3 rotas, chave ausente e errada; compra com cardNumber 123; consulta ticket inexistente | 401 unauthorized nas três; 422 invalid_request na compra; 404 ticket_not_found na consulta. |
| 17 | Gates; down; inspecionar portas/containers; up novamente | Gates aprovam; nenhuma porta/container do projeto ativo após down; seed e credenciais funcionam ao subir novamente. |
| 18 | Auditar documentação, contratos, relatórios, estado, AGENTS e PRs | Rastreabilidade completa, relatórios imutáveis/aprovados e sobreposição real de commits dos PRs mergeados. |

## Carga HTTP prescrita

Com E4/KEY/API definidos, o comando abaixo reproduz a carga. O runner automatizado dispara as mesmas 30 requisições concorrentes e verifica corpos/status.

```bash
seq 30 | xargs -P 30 -I{} curl -s -o /dev/null -w '%{http_code}\n' \
  -X POST "$API/api/partner/events/$E4/purchases" \
  -H "X-Api-Key: $KEY" -H 'Content-Type: application/json' \
  -d '{"buyerEmail":"carga{}@example.com","cardNumber":"4000000000000001"}' \
  | sort | uniq -c
```

Testar também precedência combinada de erros, proteção por HTTP direto, outros cartões válidos e inválidos, edição com data passada e tentativa de republicar cancelado conforme contratos. Esses testes cobrem regras obrigatórias além da sequência demonstrativa. Falha em qualquer passo de produto torna a entrega incompleta, mesmo com relatórios isolados verdes.

## Resultado local W6/F07

No commit `277fb2360e3d9c4e41cb6bca04f74c0a8cab833b`, os passos operacionais/funcionais 1–17 foram exercitados em clone limpo da feature, com 46 testes, compras pelos dois canais, prazos reais, duas rodadas de carga e down/up preservando dados/seed. Naquela etapa local, o gate retornou exit 2: auditoria formal do passo 18 e execução na main ainda dependiam dos PRs reais. [Reavaliação independente](features/F07/reports/20261203T143900-0300-277fb23.md). Isso não declara os 18 passos integralmente aprovados na main.

## Resultado final na main publicada

Nova avaliação independente no commit `0f07aae0a0f3074dbd3791c2669ebad17cac0059`: **18/18 passos PASS, 46/46 testes PASS e gate completo exit 0**. Clone novo do GitHub, árvore limpa, tempos reais de pagamento, down/up preservando dados e seed, PRs #1–#5 mergeados e sobreposição original de 117 segundos. [Relatório final](features/F07/reports/20261203T150602-0300-0f07aae.md). Os relatórios locais anteriores permanecem como histórico, inclusive falha e bloqueio já resolvidos. Envio à Full Cycle não realizado.
