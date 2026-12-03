# F04 — API de parceiros: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: F02, F03.
Provê: Três rotas HTTP fixas e compras do canal parceiro usando o mesmo domínio.
Wave: W4. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Adaptador HTTP fino sobre serviços F02/F03, sem duplicar regra de lotação. X-Api-Key validada antes do parse/validação do corpo, inclusive JSON malformado com chave ausente. E-mail com formato válido e cardNumber string de 16 dígitos. Chave de demonstração pública apenas para ambiente local. Códigos e payloads exatos em docs/api-contract.md. F04 não muda schema/serviço de compra sem coordenação com F05.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC04-01, AC04-02, AC04-03, AC04-04.
Cross-feature sob responsabilidade: CF04, CF05.
