import assert from 'node:assert/strict';
import { test, after } from 'node:test';

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const password = 'Teste-F01-local-2026!';
let sequence = 0;
const email = () => `f01-${Date.now()}-${++sequence}@example.test`;
class Browser {
  cookie = '';
  async request(path, options = {}) {
    const response = await fetch(base + path, {
      ...options, redirect: 'manual',
      headers: { ...(this.cookie ? { cookie: this.cookie } : {}), ...options.headers },
    });
    for (const value of response.headers.getSetCookie()) {
      if (value.startsWith('catraca_sid=')) this.cookie = value.split(';')[0];
    }
    const text = await response.text();
    return { status: response.status, headers: response.headers, text };
  }
  async form(path) {
    const result = await this.request(path);
    assert.equal(result.status, 200, `${path} deve oferecer formulário HTML`);
    const token = result.text.match(/name="_csrf" value="([a-f0-9]{64})"/);
    assert.ok(token, 'formulário deve ter token CSRF');
    return { ...result, csrf: token[1] };
  }
  async post(path, data, headers = {}) {
    return this.request(path, { method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
      body: new URLSearchParams(data).toString() });
  }
  async login(login, pass) {
    const form = await this.form('/login');
    return this.post('/login', { _csrf: form.csrf, email: login, password: pass });
  }
}

test('AC01-01: cadastro por formulário, login, logout e revogação da sessão', async () => {
  const browser = new Browser();
  const login = email();
  const form = await browser.form('/register');
  assert.match(form.text, /name="name"/);
  assert.match(form.text, /type="email"/);
  assert.match(form.text, /type="password"/);
  const result = await browser.post('/register', { _csrf: form.csrf, name: 'Participante F01', email: login, password });
  assert.equal(result.status, 303);
  assert.equal(result.headers.get('location'), '/login?registered=1');
  assert.equal((await browser.login(login, password)).status, 303);
  const account = await browser.form('/account');
  assert.match(account.text, /Participante F01/);
  assert.match(account.text, /Participante/);
  const oldCookie = browser.cookie;
  assert.equal((await browser.post('/logout', { _csrf: account.csrf })).status, 303);
  assert.equal((await browser.request('/account')).status, 401);
  browser.cookie = oldCookie;
  assert.equal((await browser.request('/account')).status, 401, 'cookie antigo deve estar revogado no servidor');
});

test('AC01-01: entradas inválidas e duplicadas não criam contas', async () => {
  const browser = new Browser();
  const form = await browser.form('/register');
  const login = email();
  for (const invalid of [
    { name: '', email: login, password },
    { name: 'A', email: 'invalido', password },
    { name: 'A', email: login, password: '' },
    { name: 'A', email: login, password: 'curta' },
    { name: 'A', email: login, password: 'x'.repeat(129) },
  ]) assert.equal((await browser.post('/register', { _csrf: form.csrf, ...invalid })).status, 422);
  assert.equal((await browser.login(login, password)).status, 401);
  const current = await browser.form('/register');
  const valid = { _csrf: current.csrf, name: 'Original', email: login, password };
  assert.equal((await browser.post('/register', valid)).status, 303);
  assert.equal((await browser.post('/register', { ...valid, email: login.toUpperCase(), name: 'Duplicado' })).status, 409);
  assert.equal((await browser.login(login.toUpperCase(), password)).status, 303);
  const account = await browser.form('/account');
  assert.match(account.text, /Original/);
  assert.doesNotMatch(account.text, /Duplicado/);
});

test('AC01-01: credenciais incorretas, formulário adulterado e CSRF rejeitados', async () => {
  const browser = new Browser();
  assert.equal((await browser.login('participante@example.test', 'incorreta')).status, 401);
  assert.equal((await browser.login('ausente@example.test', password)).status, 401);
  const form = await browser.form('/register');
  const valid = { name: 'Teste', email: email(), password };
  assert.equal((await browser.post('/register', valid)).status, 403);
  assert.equal((await browser.post('/register', { ...valid, _csrf: 'a'.repeat(64) })).status, 403);
  assert.equal((await browser.post('/register', { ...valid, _csrf: form.csrf }, { origin: 'https://outro.example' })).status, 403);
  const result = await browser.request('/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
  assert.equal(result.status, 400);
});

test('AC01-02: três contas da seed autenticam com os papéis esperados', async () => {
  for (const [login, pass, role] of [
    ['organizador.a@example.test', 'Catraca-A-local-2026!', 'Organizador'],
    ['organizador.b@example.test', 'Catraca-B-local-2026!', 'Organizador'],
    ['participante@example.test', 'Catraca-P-local-2026!', 'Participante'],
  ]) {
    const browser = new Browser();
    assert.equal((await browser.login(login, pass)).status, 303);
    const account = await browser.form('/account');
    assert.match(account.text, new RegExp(role));
    assert.equal((await browser.request('/organizer')).status, role === 'Organizador' ? 200 : 403);
  }
});

test('AC01-02: cadastro público não permite escolher papel ou se tornar organizador', async () => {
  const browser = new Browser();
  const form = await browser.form('/register');
  const login = email();
  assert.equal((await browser.post('/register', { _csrf: form.csrf, name: 'Tentativa', email: login, password, role: 'organizer' })).status, 422);
  assert.equal((await browser.login(login, password)).status, 401);
});

test('AC01-03: área e operações de organizador bloqueadas na borda HTTP', async () => {
  const visitor = new Browser();
  const participant = new Browser();
  assert.equal((await participant.login('participante@example.test', 'Catraca-P-local-2026!')).status, 303);
  for (const path of ['/organizer', '/organizer/events', '/organizer/events/qualquer-id', '/organizer/events/qualquer-id/publish']) {
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
      const a = await visitor.request(path, { method });
      const b = await participant.request(path, { method });
      assert.equal(a.status, 401, `${method} ${path}: visitante`);
      assert.equal(b.status, 403, `${method} ${path}: participante`);
      assert.doesNotMatch(a.text + b.text, /organizador\.[ab]@example\.test/);
    }
  }
});

test('AC01-01: sessão rotacionada, cookies protegidos e logout exige CSRF', async () => {
  const browser = new Browser();
  const initial = await browser.form('/login');
  const anonymous = browser.cookie;
  const login = await browser.post('/login', { _csrf: initial.csrf, email: 'participante@example.test', password: 'Catraca-P-local-2026!' });
  assert.equal(login.status, 303);
  assert.notEqual(browser.cookie, anonymous);
  const cookie = login.headers.getSetCookie().find(c => c.startsWith('catraca_sid='));
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.equal((await browser.request('/account')).headers.get('cache-control'), 'no-store');
  assert.equal((await browser.post('/logout', {})).status, 403);
  assert.equal((await browser.request('/account')).status, 200);
  assert.equal((await browser.request('/logout')).status, 404);
  const stale = new Browser(); stale.cookie = anonymous;
  assert.equal((await stale.request('/account')).status, 401);
});

test('AC01-01: cadastro simultâneo com mesmo e-mail cria uma única conta', async () => {
  const browser = new Browser();
  const form = await browser.form('/register');
  const body = { _csrf: form.csrf, name: 'Concorrente', email: email(), password };
  const results = await Promise.all([browser.post('/register', body), browser.post('/register', body)]);
  assert.deepEqual(results.map(r => r.status).sort(), [303, 409]);
});

test('AC01-01: nome exibido como texto, sem executar marcação HTML', async () => {
  const browser = new Browser();
  const form = await browser.form('/register');
  const login = email();
  assert.equal((await browser.post('/register', { _csrf: form.csrf, name: '<script>alert(1)</script>', email: login, password })).status, 303);
  assert.equal((await browser.login(login, password)).status, 303);
  const account = await browser.form('/account');
  assert.match(account.text, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(account.text, /<script>/);
});

// Consultas administrativas são usadas somente no banco descartável do harness.
let testPool;
async function isolatedDatabase() {
  assert.equal(process.env.PGDATABASE, 'catraca_test', 'Testes SQL exigem banco de teste isolado');
  testPool ??= (await import('../src/db/pool.mjs')).pool;
  return testPool;
}
after(async () => { if (testPool) await testPool.end(); });

test('AC01-02: migrations/seed repetíveis preservam IDs, senhas e contas existentes', async () => {
  const db = await isolatedDatabase();
  const { initializeDatabase, seedAccounts } = await import('../src/db/setup.mjs');
  const { hashPassword } = await import('../src/services/identity.mjs');
  const emails = seedAccounts.map(a => a.email);
  const before = (await db.query('SELECT id,email,password_hash,role FROM users WHERE email=ANY($1) ORDER BY email', [emails])).rows;
  assert.equal(before.length, 3);
  const count = Number((await db.query('SELECT count(*) FROM users')).rows[0].count);
  const migrationsBefore = (await db.query('SELECT * FROM schema_migrations ORDER BY version')).rows;
  const changed = await hashPassword('Senha-alterada-local-2026!');
  const account = before.find(a => a.email === 'participante@example.test');
  try {
    await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [changed, account.id]);
    await initializeDatabase(db);
    await initializeDatabase(db);
    const afterSeed = (await db.query('SELECT id,email,password_hash,role FROM users WHERE email=ANY($1) ORDER BY email', [emails])).rows;
    assert.deepEqual(afterSeed, before.map(a => a.id === account.id ? { ...a, password_hash: changed } : a));
    assert.equal(Number((await db.query('SELECT count(*) FROM users')).rows[0].count), count);
    assert.deepEqual((await db.query('SELECT * FROM schema_migrations ORDER BY version')).rows, migrationsBefore);
    const browser = new Browser();
    assert.equal((await browser.login(account.email, 'Senha-alterada-local-2026!')).status, 303);
  } finally { await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [account.password_hash, account.id]); }
});

test('AC01-01: senhas derivadas com salt e sessão expirada rejeitada', async () => {
  const db = await isolatedDatabase();
  const { hashPassword, verifyPassword, digest } = await import('../src/services/identity.mjs');
  const hash1 = await hashPassword(password);
  const hash2 = await hashPassword(password);
  assert.notEqual(hash1, hash2);
  assert.ok(await verifyPassword(password, hash1));
  assert.equal(await verifyPassword('senha-errada', hash1), false);
  assert.equal((await db.query('SELECT count(*) FROM users WHERE password_hash NOT LIKE $1', ['scrypt:%'])).rows[0].count, '0');
  const browser = new Browser();
  assert.equal((await browser.login('participante@example.test', 'Catraca-P-local-2026!')).status, 303);
  const token = browser.cookie.slice(12);
  assert.equal((await db.query('SELECT count(*) FROM sessions WHERE token_hash=$1', [token])).rows[0].count, '0');
  await db.query("UPDATE sessions SET expires_at=now()-interval '1 second' WHERE token_hash=$1", [digest(token)]);
  assert.equal((await browser.request('/account')).status, 401);
});
