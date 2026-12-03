import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import pg from 'pg';
import { setTimeout as delay } from 'node:timers/promises';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F02 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
const base = 'http://127.0.0.1:3000';
const future = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16);
const valid = (extra = {}) => ({ name: 'Show F02', startsAt: future(), location: 'Bar F02', capacity: '5', price: '100.00', ...extra });
class Client {
  cookie = '';
  async request(path, method = 'GET', data) {
    const response = await fetch(base + path, { method, redirect: 'manual', headers: {
      cookie: this.cookie, ...(data ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
    body: data ? new URLSearchParams(data) : undefined });
    for (const c of response.headers.getSetCookie()) this.cookie = c.split(';')[0];
    const text = await response.text();
    return { status: response.status, text, location: response.headers.get('location'), csrf: text.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1] };
  }
  async login(who = 'a') {
    const form = await this.request('/login');
    const email = who === 'p' ? 'participante@example.test' : `organizador.${who}@example.test`;
    const password = `Catraca-${who === 'p' ? 'P' : who.toUpperCase()}-local-2026!`;
    assert.equal((await this.request('/login', 'POST', { _csrf: form.csrf, email, password })).status, 303);
    return this;
  }
  async create(extra = {}) {
    const form = await this.request('/organizer/events');
    assert.equal(form.status, 200);
    const result = await this.request('/organizer/events', 'POST', { _csrf: form.csrf, ...valid(extra) });
    assert.equal(result.status, 303);
    assert.match(result.location, /^\/organizer\/events\/[a-f0-9-]{36}$/);
    return { path: result.location, id: result.location.split('/').at(-1) };
  }
}

test('AC02-01/03: criação gera rascunho do dono e URL estável de gestão', async () => {
  const a = await new Client().login();
  const event = await a.create({ owner_id: 'forjado', state: 'published', name: 'Rascunho exclusivo A' });
  const row = (await db.query('SELECT e.*,u.email FROM events e JOIN users u ON u.id=e.owner_id WHERE e.id=$1', [event.id])).rows[0];
  assert.equal(row.state, 'draft'); assert.equal(row.email, 'organizador.a@example.test');
  assert.equal(row.capacity, 5); assert.equal(row.price_cents, 10000);
  const manage = await a.request(event.path);
  assert.equal(manage.status, 200); assert.match(manage.text, /Rascunho exclusivo A/);
  assert.match(manage.text, /Publicar evento/); assert.match(manage.text, /Salvar alterações/);
  assert.doesNotMatch((await new Client().request('/')).text, /Rascunho exclusivo A/);
});

test('AC02-01: campos inválidos não persistem na criação', async () => {
  const a = await new Client().login(); const form = await a.request('/organizer/events');
  const before = (await db.query('SELECT count(*) FROM events')).rows[0].count;
  for (const input of [
    { name: ' ' }, { location: '' }, { startsAt: '2000-01-01T12:00' }, { startsAt: '' },
    { startsAt: '2099-02-30T12:00' }, { startsAt: '2099-01-01T25:00' },
    { capacity: '0' }, { capacity: '-1' }, { capacity: '1.5' }, { capacity: '2147483648' },
    { price: '0' }, { price: '-1' }, { price: '1.001' }, { price: 'NaN' }, { price: '21474836.48' },
  ]) {
    assert.equal((await a.request('/organizer/events', 'POST', { _csrf: form.csrf, ...valid(input) })).status, 422, JSON.stringify(input));
    assert.equal((await db.query('SELECT count(*) FROM events')).rows[0].count, before);
  }
});

test('AC02-02: publicação inclui evento na vitrine pública e é repetível', async () => {
  const a = await new Client().login(); const event = await a.create({ name: 'Publicado F02', price: '123.45' });
  const page = await a.request(event.path);
  assert.equal((await a.request(`${event.path}/publish`, 'POST', { _csrf: page.csrf })).status, 303);
  assert.equal((await a.request(`${event.path}/publish`, 'POST', { _csrf: page.csrf })).status, 303);
  const storefront = await new Client().request('/');
  assert.equal(storefront.status, 200); assert.match(storefront.text, /Publicado F02/);
  assert.match(storefront.text, /123,45/); assert.match(storefront.text, /Bar F02/);
  assert.doesNotMatch(storefront.text, /organizador\.a@example\.test/);
});

test('AC02-01/03: edição válida preserva URL e rejeita datas/valores inválidos sem escrita', async () => {
  const a = await new Client().login(); const event = await a.create();
  const page = await a.request(event.path);
  const update = valid({ name: 'Editado F02', location: 'Local novo', capacity: '10', price: '150,50' });
  const result = await a.request(event.path, 'POST', { _csrf: page.csrf, ...update });
  assert.equal(result.status, 303); assert.equal(result.location, event.path);
  const snapshot = (await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0];
  assert.equal(snapshot.price_cents, 15050); assert.equal(snapshot.capacity, 10);
  for (const input of [{ startsAt: '2000-01-01T00:00' }, { startsAt: '2099-02-30T12:00' }, { name: '' }, { location: '' }, { capacity: '0' }, { capacity: '2.5' }, { price: '0' }, { price: '-1' }]) {
    assert.equal((await a.request(event.path, 'POST', { _csrf: page.csrf, ...update, ...input })).status, 422);
    assert.deepEqual((await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0], snapshot);
  }
});

test('AC02-04/CF01: B não lista, lê, edita ou publica evento de A', async () => {
  const a = await new Client().login(); const b = await new Client().login('b');
  const event = await a.create({ name: 'SEGREDO-A-F02', location: 'LOCAL-PRIVADO-A' });
  const bList = await b.request('/organizer/events');
  assert.equal(bList.status, 200); assert.doesNotMatch(bList.text, /SEGREDO-A-F02|LOCAL-PRIVADO-A/);
  const before = (await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0];
  for (const [path, method] of [[event.path,'GET'], [event.path,'POST'], [`${event.path}/publish`,'POST']]) {
    const response = await b.request(path, method, method === 'POST' ? { _csrf: bList.csrf, ...valid() } : undefined);
    assert.equal(response.status, 404);
    assert.doesNotMatch(response.text, /SEGREDO-A-F02|LOCAL-PRIVADO-A/);
  }
  assert.deepEqual((await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0], before);
  const ownB = await b.create({ name: 'Somente B' });
  assert.equal((await b.request(ownB.path)).status, 200);
  assert.doesNotMatch((await a.request('/organizer/events')).text, /Somente B/);
});

test('AC02-04/CF01: participante e visitante não listam ou operam eventos por HTTP direto', async () => {
  const a = await new Client().login(); const p = await new Client().login('p'); const visitor = new Client();
  const event = await a.create({ name: 'Restrito F02' }); const form = await p.request('/account');
  const before = (await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0];
  for (const [client, status] of [[p,403],[visitor,401]]) {
    for (const path of ['/organizer/events', event.path, `${event.path}/publish`]) {
      for (const method of ['GET','POST','PATCH','DELETE']) {
        const response = await client.request(path, method, method === 'GET' ? undefined : { _csrf: form.csrf, ...valid() });
        assert.equal(response.status, status); assert.doesNotMatch(response.text, /Restrito F02/);
      }
    }
  }
  assert.deepEqual((await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0], before);
});

test('AC02-01/03: CSRF e identificadores inválidos não modificam evento', async () => {
  const a = await new Client().login(); const event = await a.create();
  for (const path of ['/organizer/events', event.path, `${event.path}/publish`]) {
    assert.equal((await a.request(path, 'POST', valid())).status, 403);
  }
  assert.equal((await a.request('/organizer/events/not-a-uuid')).status, 404);
  assert.equal((await a.request('/organizer/events/11111111-1111-4111-8111-111111111111')).status, 404);
  assert.equal((await db.query('SELECT state FROM events WHERE id=$1', [event.id])).rows[0].state, 'draft');
});

test('AC02-02: estado cancelled não aparece na vitrine nem permite edição/publicação (fixture SQL)', async () => {
  const a = await new Client().login(); const event = await a.create({ name: 'Cancelado fixture F02' });
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [event.id]);
  const page = await a.request(event.path);
  assert.equal(page.status, 200); assert.doesNotMatch(page.text, /Salvar alterações|Publicar evento/);
  assert.doesNotMatch((await new Client().request('/')).text, /Cancelado fixture F02/);
  assert.equal((await a.request(event.path, 'POST', { _csrf: page.csrf, ...valid() })).status, 409);
  assert.equal((await a.request(`${event.path}/publish`, 'POST', { _csrf: page.csrf })).status, 409);
});

test('AC02-01/02: campos exibidos como texto e nenhuma funcionalidade de compra antecipada', async () => {
  const a = await new Client().login(); const event = await a.create({ name: '<script>F02</script>', location: '<img src=x onerror=alert(1)>' });
  const manage = await a.request(event.path);
  assert.match(manage.text, /&lt;script&gt;F02&lt;\/script&gt;/); assert.doesNotMatch(manage.text, /<script>/);
  await a.request(`${event.path}/publish`, 'POST', { _csrf: manage.csrf });
  const home = await new Client().request('/');
  assert.match(home.text, /&lt;img/); assert.doesNotMatch(home.text, /<script>|<img src=x/);
  assert.equal((await a.request(`/events/${event.id}/purchases`, 'POST', {})).status, 404);
  assert.equal((await a.request('/api/partner/events')).status, 404);
});

test('AC02-03: edição e publicação aguardam o lock transacional do evento', async () => {
  const a = await new Client().login(); const event = await a.create();
  const form = await a.request(event.path);
  for (const path of [event.path, `${event.path}/publish`]) {
    const lock = await db.connect();
    await lock.query('BEGIN');
    await lock.query('SELECT id FROM events WHERE id=$1 FOR UPDATE', [event.id]);
    const pending = a.request(path, 'POST', { _csrf: form.csrf, ...valid({ name: 'Sob lock F02' }) });
    try {
      let blocked = false;
      for (let i = 0; i < 40; i++) {
        const { rows } = await db.query("SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock'");
        if (Number(rows[0].count) > 0) { blocked = true; break; }
        await delay(25);
      }
      assert.ok(blocked, 'Mutação deve aguardar a liberação do lock da linha');
    } finally { await lock.query('ROLLBACK'); lock.release(); }
    assert.equal((await pending).status, 303);
  }
});
