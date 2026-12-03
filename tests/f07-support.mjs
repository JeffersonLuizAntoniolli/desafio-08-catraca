import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { card } from './f03-support.mjs';

export async function api(path, body, key = 'catraca-partner-local-only') {
  const response = await fetch('http://127.0.0.1:3000/api/partner' + path, {
    method: body ? 'POST' : 'GET', headers: { ...(key === null ? {} : { 'X-Api-Key': key }), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
}
export async function buyAPI(event, ending = '0001') {
  const result = await api(`/events/${event.id}/purchases`, { buyerEmail: 'f07@example.test', cardNumber: card(ending) });
  assert.equal(result.status, 202); assert.equal(result.body.status, 'pending'); return result.body;
}
export async function buyUI(client, event, ending = '0001') {
  const response = await client.buy(event, ending); assert.equal(response.status, 303);
  const result = await api(`/tickets/${response.location.split('/').at(-1)}`); assert.equal(result.status, 200); return result.body;
}
export async function settled(ticket, expected = 'confirmed', limit = 10000) {
  const deadline = Date.now() + limit;
  while (Date.now() < deadline) {
    const response = await api(`/tickets/${ticket.ticketId}`); assert.equal(response.status, 200);
    if (response.body.status === expected) return response.body;
    await delay(50);
  }
  assert.fail(`Ingresso não alcançou ${expected} em ${limit}ms`);
}
export function panel(response) {
  assert.equal(response.status, 200);
  const result = {};
  for (const key of ['confirmed','pending','check-ins','available','revenue-cents','refunded']) {
    const match = response.text.match(new RegExp(`data-metric="${key}" data-value="(\\d+)"`));
    assert.ok(match, `Métrica ${key} ausente no HTML da gestão`);
    result[key] = Number(match[1]);
  }
  return result;
}
export const metrics = (extra = {}) => ({ confirmed: 0, pending: 0, 'check-ins': 0, available: 0, 'revenue-cents': 0, refunded: 0, ...extra });
export const checkIn = (client, event, code) => client.request(`${event.path}/check-in`, 'POST', { _csrf: client.csrf, code });
export function message(response, expected) {
  assert.equal(response.status, 200); assert.ok(response.text.includes(`<p role="status">${expected}</p>`), expected);
}
