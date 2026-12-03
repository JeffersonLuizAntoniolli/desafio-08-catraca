# Evidência de interface — F01

Data: 2026-12-02, aproximadamente 22:19–22:21, America/Sao_Paulo (UTC−03).
Ferramenta: mcp__cua_repl, Microsoft Edge via janela nativa Windows.
Origem testada: http://localhost:3191 (stack exclusiva catraca08-f01-independent-ui; PostgreSQL catraca_test em tmpfs).

Registro manual fiel dos efeitos observados por árvore de acessibilidade e screenshots durante a sessão. Não contém a árvore global do navegador nem dados das outras guias. Os screenshots foram inspecionados na ferramenta; este arquivo preserva os efeitos textuais, sem afirmar que há PNG anexado.

1. GET /register mostrou título “Criar conta de participante”, campos Nome, E-mail, Senha (8 a 128 caracteres) e botão “Criar conta”. Não houve seletor de papel.
2. Preenchidos nome “Avaliador independente F01”, email “independent-ui-f01@example.test” e senha fictícia descartável; acionado “Criar conta”. Efeito: URL /login?registered=1 e texto “Conta criada. Entre com seu e-mail e senha.”
3. Preenchido login da nova conta e acionado “Entrar”. Efeito observado:
   - URL http://localhost:3191/account
   - título “Minha conta”
   - “Nome: Avaliador independente F01”
   - “E-mail: independent-ui-f01@example.test”
   - “Perfil: Participante”
   - navegação “Minha conta” e botão “Sair”.
4. Navegação direta pela barra de endereços para /organizer. Efeito: título “Acesso negado” e texto “Área exclusiva de organizadores.”
5. Acionado botão “Sair”. Efeito: /login, título “Entrar”, formulário de entrada e navegação anônima.
6. Navegação direta para /account. Efeito: título “Autenticação necessária”, link “Entre para continuar.” e navegação anônima.
7. Guia exclusiva de avaliação fechada. A senha descartável não foi salva no gerenciador do navegador.

A ação de clique por índice inicialmente retornou “coordinate input geometry is unavailable”; a nova observação com screenshot permitiu clicar por coordenada. Não foi falha do aplicativo. A API de navegador Edge não estava conectada; a UI foi operada pela janela nativa existente, em uma guia nova.

A persistência da conta criada pela UI foi conferida depois via SQL no mesmo banco descartável: exatamente uma linha com esse email, nome correspondente e role=participant. Ver http-sql.jsonl, evento ui-account-db. O status HTTP de cada tela não foi inferido da árvore: os status estão comprovados na execução HTTP complementar, incluindo cookie antigo após logout.
