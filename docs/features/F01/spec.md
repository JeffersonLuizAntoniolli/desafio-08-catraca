# F01 — Identidade e acesso: especificação

Status: implementado na branch feature/f01. Veredito independente e estado final em [project-state.json](../../../project-state.json). [PRD](../../PRD.md) · [Plano](plan.md) · [Contrato](contract.md).

## Interfaces e dependências
Consome: nenhuma feature; infraestrutura W0.
Provê: Identidade autenticada, papel e sessão; seed das três contas.
Wave: W1. Contratos compartilhados: [arquitetura](../../architecture.md), [API](../../api-contract.md).

## Decisões técnicas
Senha derivada com scrypt do Node e salt por usuário; sessão opaca persistida no PostgreSQL, cookie HttpOnly e SameSite=Lax, logout revoga a sessão. Validar origem/token CSRF nas mutações por formulário. Não confiar em papel enviado pelo cliente. Seed por e-mail único, sem recriar nem sobrescrever senha de conta existente em cada subida.

Implementação: scrypt N=32768/r=8/p=1, salt de 16 bytes e chave de 64 bytes; senha com 8–128 caracteres, nome 1–120 e e-mail normalizado até 254. Campo role no cadastro público é rejeitado. Sessão de 24h (anônima de formulário: 30min), token aleatório de 32 bytes com somente SHA-256 persistido; login rotaciona e logout revoga. Cookie local HTTP sem Secure, HttpOnly/SameSite=Lax/Path=/; não é configuração de deploy.

Rotas F01: GET/POST /register e /login, POST /logout, GET /account e /organizer. O prefixo /organizer inteiro exige autenticação e papel organizador, inclusive caminhos das próximas features; autorizado recebe 404 em endpoints ainda não implementados. Nenhuma lista ou operação de evento foi criada. / serve só entrada para autenticação, não a vitrine F02.

Startup aplica migration 001 e seed em transação com lock consultivo; checksum impede editar migration aplicada. Valores da seed constam no README. [Node crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html) e [Express API](https://expressjs.com/en/5x/api/) fundamentam as APIs usadas.

## Riscos e limites
Integrar somente sobre contratos das dependências aprovadas. Não redefinir estados, mensagens, autorização ou cálculo de vagas localmente. Nenhum relatório de avaliação atesta uma implementação futura. As entradas inválidas não podem deixar efeitos parciais. Logs/evidências não contêm senhas de sessões nem números completos de cartão.

## Critérios cobertos
AC01-01, AC01-02, AC01-03.
Cross-feature sob responsabilidade: nenhum (provedor das features posteriores).
