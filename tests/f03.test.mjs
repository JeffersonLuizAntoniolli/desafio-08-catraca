import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client, card } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'F03 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
const ticket = async id => (await db.query('SELECT * FROM tickets WHERE id=$1', [id])).rows[0];
const occupancy = async id => Number((await db.query("SELECT count(*) FROM tickets WHERE event_id=$1 AND status IN ('pending','confirmed')", [id])).rows[0].count);
const ticketId = response => { assert.equal(response.status, 303); assert.match(response.location, /^\/my-tickets\/[a-f0-9-]{36}$/); return response.location.split('/').at(-1); };

test('AC03-01/CF02: reserva imediata, código único, leitura própria e identidade não forjável', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ name: '<b>Show F03</b>' });
  const start = performance.now();
  const response = await p.buy(event, '0003', { participantId: randomUUID(), buyerEmail: 'forjado@example.test', channel: 'partner', price_cents: '1' });
  assert.ok(performance.now() - start < 1500, 'Reserva não espera gateway');
  const row = await ticket(ticketId(response));
  assert.equal(row.status, 'pending'); assert.equal(row.buyer_email, 'participante@example.test');
  assert.equal(row.channel, 'web'); assert.equal(row.price_cents, 2500); assert.equal(await occupancy(event.id), 1);
  assert.ok(row.code); assert.ok(row.participant_id);
  const detail = await p.request(response.location), list = await p.request('/my-tickets');
  for (const page of [detail, list]) {
    assert.equal(page.status, 200); assert.ok(page.text.includes(row.code)); assert.match(page.text, /Pendente/);
    assert.match(page.text, /&lt;b&gt;Show F03&lt;\/b&gt;/); assert.doesNotMatch(page.text, /<b>Show/);
  }
  const second = await ticket(ticketId(await p.buy(event))); assert.notEqual(second.code, row.code);
  const outsider = new Client(); await outsider.request('/register');
  const credentials = { email: `f03-${randomUUID()}@example.test`, password: 'F03-local-only!' };
  assert.equal((await outsider.request('/register', 'POST', { _csrf: outsider.csrf, name: 'Outro participante', ...credentials })).status, 303);
  await outsider.login('p', credentials);
  assert.equal((await outsider.request(response.location)).status, 404);
  assert.ok(!(await outsider.request('/my-tickets')).text.includes(row.code));
  assert.equal((await p.request('/my-tickets/invalid')).status, 404);
});

test('AC03-03/CF02: autenticação, papel e CSRF protegem compra e leitura', async () => {
  const a = await new Client().login('a'), p = await new Client().login(), visitor = new Client();
  const event = await a.create();
  for (const [client, status] of [[a,403],[visitor,401]]) {
    assert.equal((await client.buy(event)).status, status);
    assert.equal((await client.request('/my-tickets')).status, status);
  }
  assert.equal((await p.buy(event, '0001', { _csrf: '' })).status, 403);
  assert.equal(await occupancy(event.id), 0);
});

test('AC03-03: cartão inválido e evento indisponível não criam ingresso/job; esgotado literal', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '1' });
  for (const value of ['', '1'.repeat(15), '1'.repeat(17), 'a'.repeat(16), ' '.repeat(16)]) {
    assert.equal((await p.buy(event, '0001', { cardNumber: value })).status, 422);
  }
  assert.equal(await occupancy(event.id), 0);
  const draft = await a.create({}, false), cancelled = await a.create();
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [cancelled.id]);
  for (const e of [draft, cancelled, { id: randomUUID() }, { id: 'invalid' }]) assert.equal((await p.buy(e)).status, 404);
  ticketId(await p.buy(event));
  const full = await p.buy(event); assert.equal(full.status, 409); assert.match(full.text, /Ingressos esgotados/);
  assert.match((await p.request('/')).text, /Ingressos esgotados/);
  const counts = (await db.query('SELECT (SELECT count(*) FROM tickets WHERE event_id=$1) AS tickets, (SELECT count(*) FROM payment_jobs j JOIN tickets t ON t.id=j.ticket_id WHERE t.event_id=$1) AS jobs', [event.id])).rows[0];
  assert.deepEqual(counts, { tickets: '1', jobs: '1' });
});

test('AC03-03/R07: duas rodadas de 30 compras HTTP para 5 vagas, sem overselling', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  for (let round = 1; round <= 2; round++) {
    const event = await a.create({ capacity: '5' });
    const responses = await Promise.all(Array.from({ length: 30 }, () => p.buy(event)));
    assert.equal(responses.filter(r => r.status === 303).length, 5);
    assert.equal(responses.filter(r => r.status === 409 && r.text.includes('Ingressos esgotados')).length, 25);
    assert.equal(await occupancy(event.id), 5);
    console.log(`Concorrência rodada ${round}: 5 reservas, 25 recusas, lotação 5`);
  }
});

test('AC03-04/CF03: lotação mínima ocupada e snapshot de preço', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '2' });
  const ids = [ticketId(await p.buy(event)), ticketId(await p.buy(event))];
  const edit = extra => a.request(event.path, 'POST', { _csrf: a.csrf, ...event.input, ...extra });
  const refused = await edit({ capacity: '1' }); assert.equal(refused.status, 409); assert.match(refused.text, /vagas ocupadas/);
  assert.equal((await edit({ capacity: '3', price: '30.00' })).status, 303);
  const next = await ticket(ticketId(await p.buy(event))); assert.equal(next.price_cents, 3000);
  for (const id of ids) assert.equal((await ticket(id)).price_cents, 2500);
  assert.equal(await occupancy(event.id), 3);
});

test('AC03-04/CF03: edição e compra concorrentes mantêm ocupação <= lotação', async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  for (let i = 0; i < 10; i++) {
    const event = await a.create({ capacity: '2' }); ticketId(await p.buy(event));
    const results = await Promise.all([
      a.request(event.path, 'POST', { _csrf: a.csrf, ...event.input, capacity: '1' }), p.buy(event),
    ]);
    assert.deepEqual(results.map(r => r.status).sort(), [303,409]);
    const capacity = (await db.query('SELECT capacity FROM events WHERE id=$1', [event.id])).rows[0].capacity;
    assert.ok(await occupancy(event.id) <= capacity);
  }
});

test('AC03-02: cinco finais, tempos padrão reais, reserva pendente e liberação após recusa', { timeout: 45000 }, async () => {
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create({ capacity: '5' });
  const cases = [['0001','confirmed',2,5],['0002','declined',2,5],['0003','confirmed',30,40],['0004','declined',30,40],['9999','declined',2,5]];
  const ids = [];
  for (const [ending] of cases) { const response = await p.buy(event, ending); const id = ticketId(response); ids.push(id); assert.equal((await ticket(id)).status, 'pending'); }
  assert.equal(await occupancy(event.id), 5);
  const deadline = Date.now() + 41000;
  while (Date.now() < deadline) {
    const rows = (await db.query('SELECT t.id,t.status,j.state,extract(epoch from (j.processed_at-t.created_at))::float8 AS seconds FROM tickets t JOIN payment_jobs j ON j.ticket_id=t.id WHERE t.id=ANY($1::uuid[])', [ids])).rows;
    if (rows.every(r => r.state === 'processed')) {
      for (const [i, [ending, status, min, max]] of cases.entries()) {
        const row = rows.find(r => r.id === ids[i]); assert.equal(row.status, status);
        assert.ok(row.seconds >= min && row.seconds <= max, `Final ${ending}: ${row.seconds}s fora de ${min}–${max}s`);
        console.log(`Gateway final ${ending}: ${status}, ${row.seconds.toFixed(3)}s`);
      }
      assert.equal(await occupancy(event.id), 2);
      const list = await p.request('/my-tickets'); assert.match(list.text, /Confirmado/); assert.match(list.text, /Recusado/);
      // PostgreSQL contém resultado/agenda, nunca PAN.
      const serialized = JSON.stringify((await db.query('SELECT row_to_json(t) AS ticket,row_to_json(j) AS job FROM tickets t JOIN payment_jobs j ON j.ticket_id=t.id WHERE t.id=ANY($1::uuid[])', [ids])).rows);
      for (const [ending] of cases) assert.ok(!serialized.includes(card(ending)));
      ticketId(await p.buy(event)); // Recusas realmente devolvem vaga utilizável.
      return;
    }
    await delay(100);
  }
  assert.fail('Gateway não concluiu todos os jobs no prazo');
});

test('AC03-05: reprocessamento idempotente e proteção de estados terminais/cancelamento', async () => {
  const { processPayment } = await import('../src/services/payments.mjs');
  const a = await new Client().login('a'), p = await new Client().login();
  const event = await a.create();
  const id = ticketId(await p.buy(event, '0002'));
  // Fixture de vencimento para isolar idempotência; tempos reais medidos no teste anterior.
  await db.query("UPDATE payment_jobs SET due_at=clock_timestamp()-interval '1 second' WHERE ticket_id=$1", [id]);
  await Promise.all(Array.from({ length: 8 }, () => processPayment(db, id)));
  const snapshot = await ticket(id), job = (await db.query('SELECT * FROM payment_jobs WHERE ticket_id=$1', [id])).rows[0];
  assert.equal(snapshot.status, 'declined'); assert.equal(job.state, 'processed'); assert.equal(await occupancy(event.id), 0);
  await processPayment(db, id); assert.deepEqual(await ticket(id), snapshot);
  assert.deepEqual((await db.query('SELECT * FROM payment_jobs WHERE ticket_id=$1', [id])).rows[0], job);
  assert.equal(Number((await db.query('SELECT count(*) FROM tickets WHERE event_id=$1', [event.id])).rows[0].count), 1);
  for (const status of ['confirmed','declined','cancelled','refunded']) {
    const next = ticketId(await p.buy(event));
    await db.query('UPDATE tickets SET status=$1 WHERE id=$2', [status, next]);
    await db.query("UPDATE payment_jobs SET due_at=clock_timestamp()-interval '1 second' WHERE ticket_id=$1", [next]);
    await processPayment(db, next); assert.equal((await ticket(next)).status, status);
  }
  const next = ticketId(await p.buy(event));
  await db.query("UPDATE events SET state='cancelled' WHERE id=$1", [event.id]);
  await db.query("UPDATE payment_jobs SET due_at=clock_timestamp()-interval '1 second' WHERE ticket_id=$1", [next]);
  await processPayment(db, next); assert.equal((await ticket(next)).status, 'pending');
  // F06 fará pending->cancelled atomicamente; aqui prova-se apenas que gateway não ressuscita evento.
});
