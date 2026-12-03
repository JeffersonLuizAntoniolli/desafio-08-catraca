import assert from 'node:assert/strict';
import { test } from 'node:test';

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
