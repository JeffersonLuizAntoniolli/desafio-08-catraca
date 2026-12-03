import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client, card } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F04 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
const key = 'catraca-partner-local-only';
const api = async (path, { method = 'GET', body, apiKey = key, type = 'application/json' } = {}) => {
  const response = await fetch('http://127.0.0.1:3000/api/partner' + path, {
    method, headers: { ...(apiKey === null ? {} : { 'X-Api-Key': apiKey }), 'Content-Type': type }, body,
  });
  return { status: response.status, data: await response.json() };
};
const buy = (eventId, ending = '0001', extra = {}) => api(`/events/${eventId}/purchases`, {
  method: 'POST', body: JSON.stringify({ buyerEmail: 'participante@example.test', cardNumber: card(ending), ...extra }),
});
const error = (result, status, code) => assert.deepEqual(result, { status, data: { error: code } });
const counts = async () => (await db.query('SELECT (SELECT count(*) FROM tickets) AS tickets, (SELECT count(*) FROM payment_jobs) AS jobs')).rows[0];

test('AC04-03: chave precede corpo e recurso em todas as rotas, sem efeitos', async () => {
  const before = await counts();
  for (const apiKey of [null, '', 'invalid']) {
    for (const path of ['/events', '/tickets/invalid', `/tickets/${randomUUID()}`]) {
      error(await api(path, { apiKey }), 401, 'unauthorized');
    }
    for (const body of ['{', JSON.stringify({ buyerEmail: 'invalid' }), 'x'.repeat(17000)]) {
      error(await api('/events/invalid/purchases', { method: 'POST', apiKey, body }), 401, 'unauthorized');
    }
  }
  assert.deepEqual(await counts(), before);
});

test('AC04-01/CF04: listagem reflete publicação, ocupação e recusa como na vitrine', async () => {
  const a = await new Client().login('a');
  const event = await a.create({ name: 'Listagem F04', capacity: '1', price: '123.45' }, false);
  const cancelled = await a.create({ name: 'Cancelado fixture F04' });
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [cancelled.id]);
  let list = await api('/events'); assert.equal(list.status, 200); assert.ok(Array.isArray(list.data));
  assert.ok(!list.data.some(e => [event.id, cancelled.id].includes(e.id)));
  assert.equal((await a.request(`${event.path}/publish`, 'POST', { _csrf: a.csrf })).status, 303);
  const listed = async () => (await api('/events')).data.find(e => e.id === event.id);
  assert.deepEqual(await listed(), { id: event.id, name: event.input.name, startsAt: new Date(event.input.startsAt + 'Z').toISOString(), priceCents: 12345, availableSeats: 1 });
  const purchase = await buy(event.id, '0002'); assert.equal(purchase.status, 202);
  assert.equal((await listed()).availableSeats, 0);
  assert.match((await a.request('/')).text, /Listagem F04<\/h2>[\s\S]*?Vagas disponíveis: 0/);
  const deadline = Date.now() + 10000;
  while ((await api(`/tickets/${purchase.data.ticketId}`)).data.status === 'pending' && Date.now() < deadline) await delay(100);
  assert.equal((await api(`/tickets/${purchase.data.ticketId}`)).data.status, 'declined');
  assert.equal((await listed()).availableSeats, 1);
  assert.match((await a.request('/')).text, /Listagem F04<\/h2>[\s\S]*?Vagas disponíveis: 1/);
  assert.ok(!(await api('/events')).data.some(e => e.id === cancelled.id));
});

test('AC04-02: payloads exatos, qualquer canal, checkedIn separado e nenhum vínculo por e-mail', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create();
  const start = performance.now();
  const response = await buy(event.id, '0003', { participantId: randomUUID(), channel: 'web', priceCents: 1 });
  assert.ok(performance.now() - start < 1500, 'API deve responder antes do gateway');
  assert.equal(response.status, 202);
  const { ticketId, code } = response.data;
  assert.equal(typeof ticketId, 'string'); assert.equal(typeof code, 'string'); assert.ok(code);
  assert.deepEqual(response.data, { ticketId, code, status: 'pending' });
  assert.deepEqual(await api(`/tickets/${ticketId}`), { status: 200, data: { ticketId, code, eventId: event.id, status: 'pending', checkedIn: false } });
  const stored = (await db.query('SELECT * FROM tickets WHERE id=$1', [ticketId])).rows[0];
  assert.equal(stored.participant_id, null); assert.equal(stored.channel, 'partner'); assert.equal(stored.price_cents, 2500);
  assert.equal(stored.buyer_email, 'participante@example.test');
  assert.ok(!(await p.request('/my-tickets')).text.includes(code));
  assert.equal((await p.request(`/my-tickets/${ticketId}`)).status, 404);
  const web = await p.buy(event, '0001'); assert.equal(web.status, 303);
  const webId = web.location.split('/').at(-1);
  const webTicket = await api(`/tickets/${webId}`);
  assert.equal(webTicket.status, 200); assert.equal(webTicket.data.eventId, event.id); assert.equal(webTicket.data.checkedIn, false);
  // Fixture de F05/F06: consulta lê os campos já previstos em F03, sem implementar suas operações.
  for (const id of [ticketId, webId]) {
    await db.query("UPDATE tickets SET status='confirmed',checked_in_at=clock_timestamp() WHERE id=$1", [id]);
    const checked = await api(`/tickets/${id}`);
    assert.equal(checked.data.status, 'confirmed'); assert.equal(checked.data.checkedIn, true);
    assert.deepEqual(Object.keys(checked.data).sort(), ['checkedIn','code','eventId','status','ticketId'].sort());
  }
  for (const status of ['declined','cancelled','refunded']) {
    await db.query('UPDATE tickets SET status=$1,checked_in_at=NULL WHERE id=$2', [status, ticketId]);
    assert.equal((await api(`/tickets/${ticketId}`)).data.status, status);
  }
  const serialized = JSON.stringify((await db.query('SELECT row_to_json(t) AS ticket,row_to_json(j) AS job FROM tickets t JOIN payment_jobs j ON j.ticket_id=t.id WHERE t.id=$1', [ticketId])).rows);
  assert.ok(!serialized.includes(card('0003')));
});

test('AC04-03: 422 antes de 404 antes de 409 e nenhum ingresso/job em erro', async () => {
  const a = await new Client().login('a');
  const draft = await a.create({}, false), cancelled = await a.create({ capacity: '1' }), full = await a.create({ capacity: '1' });
  assert.equal((await buy(cancelled.id, '0003')).status, 202);
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [cancelled.id]);
  assert.equal((await buy(full.id, '0003')).status, 202);
  const before = await counts();
  for (const id of ['invalid', randomUUID(), draft.id, cancelled.id, full.id]) {
    error(await api(`/events/${id}/purchases`, { method: 'POST', apiKey: null,
      body: JSON.stringify({ buyerEmail: 'a@example.test', cardNumber: card() }) }), 401, 'unauthorized');
    for (const body of ['{', '', 'null', '[]', '42', '{}', JSON.stringify({ buyerEmail: 'bad', cardNumber: card() }),
      JSON.stringify({ buyerEmail: 'a@example.test' }), JSON.stringify({ cardNumber: card() }),
      JSON.stringify({ buyerEmail: 'a@example.test', cardNumber: 123 }),
      ...['', '1'.repeat(15), '1'.repeat(17), 'a'.repeat(16)].map(cardNumber => JSON.stringify({ buyerEmail: 'a@example.test', cardNumber })),
      JSON.stringify({ buyerEmail: 'a@example.test', cardNumber: card(), padding: 'x'.repeat(17000) })]) {
      error(await api(`/events/${id}/purchases`, { method: 'POST', body }), 422, 'invalid_request');
    }
    error(await api(`/events/${id}/purchases`, { method: 'POST', type: 'application/x-www-form-urlencoded', body: 'buyerEmail=a%40example.test&cardNumber=' + card() }), 422, 'invalid_request');
  }
  for (const id of ['invalid', randomUUID(), draft.id, cancelled.id]) error(await buy(id), 404, 'event_not_available');
  error(await buy(full.id), 409, 'sold_out');
  for (const id of ['invalid', randomUUID()]) error(await api(`/tickets/${id}`), 404, 'ticket_not_found');
  assert.deepEqual(await counts(), before);
});

test('AC04-04/CF05: 2x30 POSTs em 5 vagas, cinco confirmados e zero vagas em até 10s', async () => {
  const a = await new Client().login('a');
  for (let round = 1; round <= 2; round++) {
    const event = await a.create({ capacity: '5' });
    const start = performance.now();
    const responses = await Promise.all(Array.from({ length: 30 }, () => buy(event.id)));
    assert.equal(responses.filter(r => r.status === 202).length, 5);
    assert.equal(responses.filter(r => r.status === 409 && r.data.error === 'sold_out').length, 25);
    const ids = responses.filter(r => r.status === 202).map(r => r.data.ticketId);
    assert.equal(new Set(responses.filter(r => r.status === 202).map(r => r.data.code)).size, 5);
    let rows;
    do {
      rows = await Promise.all(ids.map(id => api(`/tickets/${id}`)));
      if (rows.every(r => r.data.status === 'confirmed')) break;
      await delay(100);
    } while (performance.now() - start < 10000);
    assert.ok(rows.every(r => r.status === 200 && r.data.status === 'confirmed'));
    assert.ok(performance.now() - start <= 10000);
    assert.equal((await api('/events')).data.find(e => e.id === event.id).availableSeats, 0);
    assert.deepEqual((await db.query('SELECT status,count(*)::int AS count FROM tickets WHERE event_id=$1 GROUP BY status', [event.id])).rows, [{ status: 'confirmed', count: 5 }]);
    console.log(`F04 rodada ${round}: 5 respostas 202, 25 sold_out, 5 confirmados, vagas 0; ${(performance.now() - start).toFixed(0)}ms`);
  }
});

test('CF05: UI e API concorrem pelo mesmo saldo, com compras de ambos os canais', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '5', name: 'Saldo misto F04' });
  assert.equal((await p.buy(event, '0001')).status, 303);
  assert.equal((await buy(event.id)).status, 202);
  const responses = await Promise.all(Array.from({ length: 30 }, (_, i) => i % 2 ? buy(event.id) : p.buy(event, '0001')));
  assert.equal(responses.filter(r => [202,303].includes(r.status)).length, 3);
  assert.equal(responses.filter(r => r.status === 409).length, 27);
  const rows = (await db.query('SELECT channel,count(*)::int AS count FROM tickets WHERE event_id=$1 GROUP BY channel', [event.id])).rows;
  assert.equal(rows.length, 2); assert.equal(rows.reduce((sum, r) => sum + r.count, 0), 5);
  assert.equal((await api('/events')).data.find(e => e.id === event.id).availableSeats, 0);
  assert.match((await p.request('/')).text, /Saldo misto F04<\/h2>[\s\S]*?Vagas disponíveis: 0[\s\S]*?Ingressos esgotados/);
});
