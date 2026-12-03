import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F05 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
const ticket = async id => (await db.query('SELECT * FROM tickets WHERE id=$1', [id])).rows[0];
const check = (client, event, code, extra = {}) => client.request(`${event.path}/check-in`, 'POST', { _csrf: client.csrf, code, ...extra });
async function buy(client, event, ending = '0001') {
  const response = await client.buy(event, ending);
  assert.equal(response.status, 303);
  return ticket(response.location.split('/').at(-1));
}
async function settled(row, status) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const current = await ticket(row.id);
    if (current.status === status) return current;
    await delay(100);
  }
  assert.fail(`Ingresso não alcançou ${status}`);
}
function message(response, expected, status = 200) {
  assert.equal(response.status, status);
  assert.ok(response.text.includes(`<p role="status">${expected}</p>`), expected);
}

test('AC05-01/CF07: formulário na gestão e mensagens literais em ordem R10', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ name: 'Evento F05' }), other = await a.create();
  const pending = await buy(p, event, '0003');
  const declined = await buy(p, event, '0002');
  const confirmed = await buy(p, event);
  const foreign = await buy(p, other);
  const management = await a.request(event.path);
  assert.equal(management.status, 200);
  assert.ok(management.text.includes(`action="${event.path}/check-in"`));
  assert.match(management.text, /name="code"/);
  message(await check(a, event, randomUUID()), 'Ingresso inválido para este evento');
  message(await check(a, event, foreign.code), 'Ingresso inválido para este evento');
  for (const invalid of ['', 'not-a-code', '<script>alert(1)</script>']) {
    const response = await check(a, event, invalid);
    message(response, 'Ingresso inválido para este evento');
    assert.ok(!response.text.includes('<script>alert(1)</script>'));
  }
  message(await check(a, event, pending.code), 'Ingresso não confirmado');
  await settled(declined, 'declined'); await settled(confirmed, 'confirmed');
  message(await check(a, event, declined.code), 'Ingresso não confirmado');
  message(await check(a, event, confirmed.code), 'Entrada liberada');
  message(await check(a, event, confirmed.code), 'Ingresso já utilizado');
  // Fixture SQL declarada: F06 ainda não implementada. Combina erros para provar precedência.
  await db.query("UPDATE tickets SET status='refunded' WHERE id=$1", [confirmed.id]);
  message(await check(a, event, confirmed.code), 'Ingresso não confirmado');
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [event.id]);
  message(await check(a, event, foreign.code), 'Ingresso inválido para este evento');
  message(await check(a, event, randomUUID()), 'Ingresso inválido para este evento');
  for (const row of [pending, declined, confirmed]) message(await check(a, event, row.code), 'Evento cancelado');
  assert.match((await a.request(event.path)).text, /Evento cancelado/);
  assert.equal((await ticket(pending.id)).checked_in_at, null);
  assert.equal((await ticket(declined.id)).checked_in_at, null);
  assert.equal((await ticket(foreign.id)).checked_in_at, null);
});

test('AC05-02/CF08: 30 check-ins simultâneos liberam uma entrada e preservam confirmed/preço/ocupação', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create(), row = await settled(await buy(p, event), 'confirmed');
  const results = await Promise.all(Array.from({ length: 30 }, () => check(a, event, row.code)));
  for (const response of results) assert.equal(response.status, 200);
  assert.equal(results.filter(r => r.text.includes('<p role="status">Entrada liberada</p>')).length, 1);
  assert.equal(results.filter(r => r.text.includes('<p role="status">Ingresso já utilizado</p>')).length, 29);
  const snapshot = await ticket(row.id);
  assert.ok(snapshot.checked_in_at);
  assert.deepEqual({ ...snapshot, checked_in_at: null }, row);
  message(await check(a, event, row.code), 'Ingresso já utilizado');
  assert.deepEqual(await ticket(row.id), snapshot);
  const counts = (await db.query("SELECT count(*) FILTER (WHERE checked_in_at IS NOT NULL) AS checked, count(*) FILTER (WHERE status='confirmed') AS confirmed, count(*) FILTER (WHERE status IN ('pending','confirmed')) AS occupied FROM tickets WHERE event_id=$1", [event.id])).rows[0];
  assert.deepEqual(counts, { checked: '1', confirmed: '1', occupied: '1' });
  console.log('Concorrência F05: 1 entrada liberada, 29 já utilizados; confirmed=1, checkedIn=1, ocupação=1');
});

test('AC05-03/CF06: proprietário, papel, sessão e CSRF antes de dados privados ou mutação', async () => {
  const a = await new Client().login('a'), b = await new Client().login('b'), p = await new Client().login(), visitor = new Client();
  const event = await a.create({ name: 'Evento privado F05' }), row = await settled(await buy(p, event), 'confirmed');
  for (const [client, expected] of [[b,404], [p,403], [visitor,401]]) {
    for (const code of [row.code, randomUUID()]) {
      const response = await check(client, event, code);
      assert.equal(response.status, expected);
      for (const secret of [event.input.name, row.code, 'Entrada liberada', 'Ingresso já utilizado', 'Ingresso não confirmado', 'Ingresso inválido para este evento']) assert.ok(!response.text.includes(secret));
    }
  }
  for (const csrf of ['', 'invalid', b.csrf]) assert.equal((await check(a, event, row.code, { _csrf: csrf })).status, 403);
  for (const id of ['invalid', randomUUID()]) assert.equal((await check(a, { path: `/organizer/events/${id}` }, row.code)).status, 404);
  assert.equal((await ticket(row.id)).checked_in_at, null);
  message(await check(a, event, row.code), 'Entrada liberada');
});
