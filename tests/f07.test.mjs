import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Client } from './f03-support.mjs';
import { buyUI, buyAPI, settled, panel, metrics, checkIn, message } from './f07-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F07 exige banco descartável');

test('AC07-01/CF14–16: preço histórico, dois canais e check-in no painel da gestão', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ name: 'Painel F07', capacity: '2', price: '100.00' });
  assert.deepEqual(panel(await a.request(event.path)), metrics({ available: 2 }));
  const first = await buyUI(p, event), second = await buyAPI(event);
  assert.deepEqual(panel(await a.request(event.path)), metrics({ pending: 2 }));
  await Promise.all([settled(first), settled(second)]);
  assert.equal((await a.request(event.path, 'POST', { _csrf: a.csrf, ...event.input, capacity: '1' })).status, 409);
  assert.equal((await a.request(event.path, 'POST', { _csrf: a.csrf, ...event.input, capacity: '3', price: '150.00' })).status, 303);
  const third = await buyAPI(event); await settled(third);
  const expected = metrics({ confirmed: 3, 'revenue-cents': 35000 });
  const shown = await a.request(event.path);
  assert.deepEqual(panel(shown), expected); assert.ok(shown.text.includes('350,00')); assert.ok(shown.text.includes('Confirmados: 3'));
  message(await checkIn(a, event, first.code), 'Entrada liberada');
  assert.deepEqual(panel(await a.request(event.path)), { ...expected, 'check-ins': 1 });
  message(await checkIn(a, event, first.code), 'Ingresso já utilizado');
  assert.deepEqual(panel(await a.request(event.path)), { ...expected, 'check-ins': 1 });
});

test('AC07-02/CF17: cancelamento zera métricas válidas e preserva quantidade de estornados', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '4', price: '70.25' });
  assert.deepEqual(panel(await a.request(event.path)), metrics({ available: 4 }));
  const confirmed = await buyUI(p, event), pending = await buyAPI(event, '0003'), declined = await buyAPI(event, '0002');
  await Promise.all([settled(confirmed), settled(declined, 'declined')]);
  message(await checkIn(a, event, confirmed.code), 'Entrada liberada');
  assert.deepEqual(panel(await a.request(event.path)), metrics({ confirmed: 1, pending: 1, 'check-ins': 1, available: 2, 'revenue-cents': 7025 }));
  const legal = [metrics({ confirmed: 1, pending: 1, 'check-ins': 1, available: 2, 'revenue-cents': 7025 }), metrics({ refunded: 1 })];
  const [cancel, ...snapshots] = await Promise.all([
    a.request(`${event.path}/cancel`, 'POST', { _csrf: a.csrf }),
    ...Array.from({ length: 20 }, () => a.request(event.path)),
  ]);
  assert.equal(cancel.status, 303);
  for (const snapshot of snapshots) assert.ok(legal.some(expected => JSON.stringify(panel(snapshot)) === JSON.stringify(expected)), 'Painel deve apresentar snapshot coerente antes ou depois da transação');
  assert.deepEqual(panel(await a.request(event.path)), metrics({ refunded: 1 }));
  assert.equal((await settled(pending, 'cancelled')).status, 'cancelled');
});

test('AC07-03/CF13: métricas somente na gestão do dono, inclusive rascunho e URL direta', async () => {
  const a = await new Client().login('a'), b = await new Client().login('b'), p = await new Client().login(), visitor = new Client();
  const event = await a.create({ name: 'Privado F07', capacity: '17' }, false);
  assert.deepEqual(panel(await a.request(event.path)), metrics({ available: 17 }));
  for (const [client, status] of [[b,404],[p,403],[visitor,401]]) {
    const response = await client.request(event.path); assert.equal(response.status, status);
    assert.ok(!response.text.includes('data-metric=')); assert.ok(!response.text.includes(event.input.name));
  }
  assert.ok(!(await b.request('/organizer/events')).text.includes(event.input.name));
  for (const id of ['invalid', randomUUID()]) assert.equal((await a.request(`/organizer/events/${id}`)).status, 404);
});
