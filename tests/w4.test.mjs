import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client, card } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test', 'Integração W4 exige banco descartável');
const db = new pg.Pool();
after(() => db.end());
async function api(path, body) {
  const response = await fetch('http://127.0.0.1:3000/api/partner' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Api-Key': process.env.PARTNER_API_KEY || 'catraca-partner-local-only', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
}

test('W4 integrada: API e UI compartilham vagas; check-in de ambos os canais aparece na API', { timeout: 20000 }, async () => {
  const organizer = await new Client().login('a'), participant = await new Client().login();
  const event = await organizer.create({ name: 'Integração W4', capacity: '2' });
  const partner = await api(`/events/${event.id}/purchases`, { buyerEmail: 'participante@example.test', cardNumber: card('0001') });
  assert.equal(partner.status, 202); assert.equal(partner.body.status, 'pending');
  const own = await participant.buy(event, '0001'); assert.equal(own.status, 303);
  const ownId = own.location.split('/').at(-1);
  const ownTicket = await api(`/tickets/${ownId}`); assert.equal(ownTicket.status, 200);
  const tickets = [partner.body, ownTicket.body];
  const deadline = Date.now() + 10000;
  while (true) {
    const states = await Promise.all(tickets.map(t => api(`/tickets/${t.ticketId}`)));
    if (states.every(r => r.status === 200 && r.body.status === 'confirmed')) break;
    assert.ok(Date.now() < deadline, 'Ambos os pagamentos devem confirmar em até 10s');
    await delay(100);
  }
  const listing = await api('/events'); assert.equal(listing.status, 200);
  assert.equal(listing.body.find(e => e.id === event.id).availableSeats, 0);
  const myTickets = await participant.request('/my-tickets');
  assert.ok(myTickets.text.includes(ownTicket.body.code));
  assert.ok(!myTickets.text.includes(partner.body.code), 'Mesmo e-mail não vincula ingresso API à conta');
  for (const ticket of tickets) {
    const checkIn = await organizer.request(`${event.path}/check-in`, 'POST', { _csrf: organizer.csrf, code: ticket.code });
    assert.equal(checkIn.status, 200); assert.match(checkIn.text, /Entrada liberada/);
    const observed = await api(`/tickets/${ticket.ticketId}`);
    assert.equal(observed.status, 200); assert.equal(observed.body.status, 'confirmed');
    assert.equal(observed.body.checkedIn, true); assert.equal(observed.body.eventId, event.id);
    const repeat = await organizer.request(`${event.path}/check-in`, 'POST', { _csrf: organizer.csrf, code: ticket.code });
    assert.equal(repeat.status, 200); assert.match(repeat.text, /Ingresso já utilizado/);
  }
  const rows = (await db.query('SELECT channel,status,price_cents,checked_in_at IS NOT NULL AS checked_in,participant_id FROM tickets WHERE event_id=$1 ORDER BY channel', [event.id])).rows;
  assert.deepEqual(rows.map(({ channel, status, price_cents, checked_in }) => ({ channel, status, price_cents, checked_in })), [
    { channel: 'partner', status: 'confirmed', price_cents: 2500, checked_in: true },
    { channel: 'web', status: 'confirmed', price_cents: 2500, checked_in: true },
  ]);
  assert.equal(rows[0].participant_id, null); assert.ok(rows[1].participant_id);
  assert.equal((await api('/events')).body.find(e => e.id === event.id).availableSeats, 0);
  console.log('PASS W4: dois canais, duas vagas, dois check-ins únicos, API checkedIn=true e preço/status preservados');
});
