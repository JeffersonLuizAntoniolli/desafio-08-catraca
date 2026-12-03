import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client, card } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F06 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
const cancel = (client, event, extra = {}) => client.request(`${event.path}/cancel`, 'POST', { _csrf: client.csrf, ...extra });
const rows = async event => (await db.query('SELECT * FROM tickets WHERE event_id=$1 ORDER BY id', [event.id])).rows;
const jobs = async event => (await db.query('SELECT j.* FROM payment_jobs j JOIN tickets t ON t.id=j.ticket_id WHERE t.event_id=$1 ORDER BY j.ticket_id', [event.id])).rows;
const eventRow = async event => (await db.query('SELECT * FROM events WHERE id=$1', [event.id])).rows[0];
async function api(path, body) {
  const response = await fetch('http://127.0.0.1:3000/api/partner' + path, {
    method: body ? 'POST' : 'GET', headers: { 'X-Api-Key': 'catraca-partner-local-only', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
}
async function buyUI(client, event, ending) {
  const result = await client.buy(event, ending); assert.equal(result.status, 303);
  return result.location.split('/').at(-1);
}
async function buyAPI(event, ending) {
  const result = await api(`/events/${event.id}/purchases`, { buyerEmail: 'f06@example.test', cardNumber: card(ending) });
  assert.equal(result.status, 202); return result.body.ticketId;
}
async function waitStatuses(event, expected) {
  const limit = Date.now() + 10000;
  while (Date.now() < limit) {
    const current = await rows(event);
    if (Object.entries(expected).every(([id, status]) => current.find(t => t.id === id)?.status === status)) return current;
    await delay(50);
  }
  assert.fail('Ingressos não atingiram os estados esperados em 10s');
}
async function sleepUntil(at) { if (Date.now() < at) await delay(at - Date.now()); }

test('AC06-01/02/03 CF09–12: cancelamento real nos dois canais, histórico e retorno tardio após 45s', { timeout: 60000 }, async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ name: 'F06 cancelamento completo', capacity: '6', price: '41.23' });
  assert.match((await a.request(event.path)).text, new RegExp(`action="${event.path}/cancel"`));
  const slowStart = Date.now();
  const slowUI = await buyUI(p, event, '0003'), slowAPI = await buyAPI(event, '0003');
  const fastUI = await buyUI(p, event, '0001'), fastAPI = await buyAPI(event, '0001');
  const declined = await buyUI(p, event, '0002');
  await waitStatuses(event, { [fastUI]: 'confirmed', [fastAPI]: 'confirmed', [declined]: 'declined', [slowUI]: 'pending', [slowAPI]: 'pending' });
  const confirmed = (await rows(event)).find(t => t.id === fastUI);
  const checkIn = await a.request(`${event.path}/check-in`, 'POST', { _csrf: a.csrf, code: confirmed.code });
  assert.equal(checkIn.status, 200); assert.match(checkIn.text, /Entrada liberada/);
  const before = await rows(event), beforeEvent = await eventRow(event);
  assert.ok(before.find(t => t.id === fastUI).checked_in_at);
  assert.ok(Date.now() - slowStart < 30000, 'Cancelar antes dos 30 segundos do gateway lento');
  const started = Date.now();
  const result = await cancel(a, event); assert.equal(result.status, 303); assert.equal(result.location, event.path);
  const elapsed = Date.now() - started; assert.ok(elapsed < 10000);
  const expected = { [fastUI]: 'refunded', [fastAPI]: 'refunded', [slowUI]: 'cancelled', [slowAPI]: 'cancelled', [declined]: 'declined' };
  const afterCancel = await waitStatuses(event, expected);
  for (const row of afterCancel) assert.deepEqual({ ...row, status: before.find(t => t.id === row.id).status }, before.find(t => t.id === row.id));
  assert.deepEqual(await eventRow(event), { ...beforeEvent, state: 'cancelled' });
  const jobSnapshot = await jobs(event); assert.ok(jobSnapshot.every(j => j.state === 'processed' && j.processed_at));
  console.log(`Cancelamento F06: ${elapsed}ms; 2 refunded, 2 cancelled, 1 declined; histórico preservado`);
  assert.ok(!(await p.request('/')).text.includes(event.input.name));
  assert.ok(!(await api('/events')).body.some(e => e.id === event.id));
  const management = await a.request(event.path);
  assert.match(management.text, /Evento cancelado/); assert.match(management.text, /Vagas disponíveis: 0/);
  assert.doesNotMatch(management.text, /Salvar alterações|Publicar evento|Fazer check-in|Cancelar evento/);
  assert.equal((await a.request(event.path, 'POST', { _csrf: a.csrf, ...event.input })).status, 409);
  assert.equal((await a.request(`${event.path}/publish`, 'POST', { _csrf: a.csrf })).status, 409);
  assert.equal((await p.buy(event, '0001')).status, 404);
  assert.deepEqual(await api(`/events/${event.id}/purchases`, { buyerEmail: 'f06@example.test', cardNumber: card('0001') }), { status: 404, body: { error: 'event_not_available' } });
  for (const row of afterCancel) {
    const checked = await a.request(`${event.path}/check-in`, 'POST', { _csrf: a.csrf, code: row.code });
    assert.equal(checked.status, 200); assert.match(checked.text, /<p role="status">Evento cancelado<\/p>/);
  }
  for (const at of [started + 10000, slowStart + 45000]) {
    await sleepUntil(at);
    assert.deepEqual(await rows(event), afterCancel);
    assert.deepEqual(await jobs(event), jobSnapshot);
    for (const row of afterCancel) {
      const response = await api(`/tickets/${row.id}`);
      assert.equal(response.status, 200); assert.equal(response.body.status, expected[row.id]);
      assert.equal(response.body.checkedIn, row.checked_in_at !== null);
    }
    const mine = await p.request('/my-tickets'); assert.match(mine.text, /Estornado/); assert.match(mine.text, /Cancelado/);
    console.log(`F06 observação após ${((Date.now() - slowStart) / 1000).toFixed(2)}s da compra lenta: estados terminais mantidos`);
  }
  const { processPayment } = await import('../src/services/payments.mjs');
  await Promise.all(afterCancel.map(t => processPayment(db, t.id)));
  assert.equal((await cancel(a, event)).status, 303);
  assert.deepEqual(await rows(event), afterCancel); assert.deepEqual(await jobs(event), jobSnapshot);
});

test('AC06-03: somente dono, sessão/CSRF válidos e evento publicado; erros sem efeitos', async () => {
  const a = await new Client().login('a'), b = await new Client().login('b'), p = await new Client().login(), visitor = new Client();
  const event = await a.create({ name: 'F06 restrito ao proprietário' }), draft = await a.create({}, false);
  await buyUI(p, event, '0003');
  const snapshot = { event: await eventRow(event), tickets: await rows(event), jobs: await jobs(event) };
  for (const [client, status] of [[b,404],[p,403],[visitor,401]]) {
    const result = await cancel(client, event); assert.equal(result.status, status);
    assert.ok(!result.text.includes(event.input.name));
  }
  for (const token of ['', b.csrf, 'invalid']) assert.equal((await cancel(a, event, { _csrf: token })).status, 403);
  for (const id of ['invalid', randomUUID()]) assert.equal((await cancel(a, { path: `/organizer/events/${id}` })).status, 404);
  const draftResult = await cancel(a, draft); assert.equal(draftResult.status, 409);
  assert.match(draftResult.text, /Somente eventos publicados podem ser cancelados/);
  assert.equal((await eventRow(draft)).state, 'draft');
  assert.deepEqual({ event: await eventRow(event), tickets: await rows(event), jobs: await jobs(event) }, snapshot);
  assert.equal((await cancel(a, event, { owner_id: randomUUID(), state: 'published' })).status, 303);
});

test('AC06-01/02: compras concorrentes e cancelamentos repetidos não deixam ingressos ativos ou vagas vendáveis', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '5' });
  await buyUI(p, event, '0003');
  const requests = Array.from({ length: 24 }, (_, i) => i % 2
    ? p.buy(event, '0003')
    : api(`/events/${event.id}/purchases`, { buyerEmail: 'race@example.test', cardNumber: card('0003') }));
  const results = await Promise.all([...requests, cancel(a, event)]);
  assert.equal(results.at(-1).status, 303);
  results.slice(0, -1).forEach((r, i) => assert.ok((i % 2 ? [303,404,409] : [202,404,409]).includes(r.status)));
  const final = await rows(event); assert.ok(final.length >= 1 && final.length <= 5);
  assert.ok(final.every(t => t.status === 'cancelled'));
  const snapshot = await jobs(event); assert.equal(snapshot.length, final.length); assert.ok(snapshot.every(j => j.state === 'processed'));
  const repeated = await Promise.all(Array.from({ length: 12 }, () => cancel(a, event)));
  assert.ok(repeated.every(r => r.status === 303));
  assert.deepEqual(await rows(event), final); assert.deepEqual(await jobs(event), snapshot);
  assert.ok(!(await api('/events')).body.some(e => e.id === event.id));
  console.log(`Corrida compra/cancelamento F06: ${final.length} ingressos terminais, 12 repetições sem efeito`);
});

test('AC06-02/CF10: pagamento em execução e cancelamento revalidam estado nas duas ordens do lock', { timeout: 15000 }, async () => {
  const { processPayment } = await import('../src/services/payments.mjs');
  const a = await new Client().login('a'), p = await new Client().login();
  async function waitsAtLeast(count) {
    for (let i = 0; i < 100; i++) {
      const row = (await db.query("SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE '%FROM events%FOR UPDATE%'")).rows[0];
      if (Number(row.count) >= count) return true;
      await delay(20);
    }
    return false;
  }
  for (const first of ['cancel', 'payment']) {
    const event = await a.create(), id = await buyUI(p, event, '0003');
    const lock = await db.connect();
    await lock.query('BEGIN');
    await lock.query('SELECT id FROM events WHERE id=$1 FOR UPDATE', [event.id]);
    // Fixture somente da corrida: vencimento se torna visível ao soltar o lock.
    await lock.query("UPDATE payment_jobs SET due_at=clock_timestamp()-interval '1 second' WHERE ticket_id=$1", [id]);
    let firstCall, secondCall, firstWaiting, bothWaiting;
    try {
      firstCall = first === 'cancel' ? cancel(a, event) : processPayment(db, id);
      firstWaiting = await waitsAtLeast(1);
      secondCall = first === 'cancel' ? processPayment(db, id) : cancel(a, event);
      bothWaiting = await waitsAtLeast(2);
    } finally { await lock.query('COMMIT'); lock.release(); }
    const result = await Promise.all([firstCall, secondCall]);
    assert.ok(firstWaiting && bothWaiting, 'As duas operações devem aguardar o lock real');
    assert.equal(result[first === 'cancel' ? 0 : 1].status, 303);
    assert.equal((await rows(event))[0].status, first === 'cancel' ? 'cancelled' : 'refunded');
    assert.equal((await eventRow(event)).state, 'cancelled');
    assert.equal((await jobs(event))[0].state, 'processed');
    console.log(`F06 lock ${first} primeiro: resultado final ${(await rows(event))[0].status}, sem reativação`);
  }
});
