# F01 — Identidade e acesso: especificação

Status: especificado; sem implementação. [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: nenhuma feature; infraestrutura W0.
Provê: Identidade autenticada, papel e sessão; seed das três contas.
Wave: W1. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Senha derivada com scrypt do Node e salt por usuário; sessão opaca persistida no PostgreSQL, cookie HttpOnly e SameSite=Lax, logout revoga a sessão. Validar origem/token CSRF nas mutações por formulário. Não confiar em papel enviado pelo cliente. Seed por e-mail único, sem recriar nem sobrescrever senha de conta existente em cada subida.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC01-01, AC01-02, AC01-03.
Cross-feature sob responsabilidade: nenhum (provedor das features posteriores).
