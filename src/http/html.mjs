export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
export const csrfField = (session) => `<input type="hidden" name="_csrf" value="${escape(session.csrf)}">`;
export function page(title, content, session = null) {
  const nav = session?.user_id
    ? `<a href="/account">Minha conta</a>${session.role === 'organizer' ? ' · <a href="/organizer">Área do organizador</a>' : ' · <a href="/my-tickets">Meus ingressos</a>'}
       <form method="post" action="/logout">${csrfField(session)}<button type="submit">Sair</button></form>`
    : '<a href="/login">Entrar</a> · <a href="/register">Criar conta</a>';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escape(title)} — Catraca</title><link rel="stylesheet" href="/style.css"></head>
    <body><header><a href="/">Catraca</a><nav aria-label="Navegação principal">${nav}</nav></header>
    <main><h1>${escape(title)}</h1>${content}</main></body></html>`;
}
export function authForm(kind, session, error = '') {
  const registration = kind === 'register';
  const title = registration ? 'Criar conta de participante' : 'Entrar';
  return page(title, `${error ? `<p role="alert">${escape(error)}</p>` : ''}
    <form method="post" action="/${kind}">${csrfField(session)}
    ${registration ? '<label for="name">Nome</label><input id="name" name="name" maxlength="120" autocomplete="name" required>' : ''}
    <label for="email">E-mail</label><input id="email" name="email" type="email" maxlength="254" autocomplete="email" required>
    <label for="password">Senha${registration ? ' (8 a 128 caracteres)' : ''}</label>
    <input id="password" name="password" type="password" ${registration ? 'minlength="8"' : ''} maxlength="128" autocomplete="${registration ? 'new-password' : 'current-password'}" required>
    <button type="submit">${registration ? 'Criar conta' : 'Entrar'}</button></form>
    <p><a href="/${registration ? 'login' : 'register'}">${registration ? 'Já tenho conta' : 'Criar conta de participante'}</a></p>`, session);
}
