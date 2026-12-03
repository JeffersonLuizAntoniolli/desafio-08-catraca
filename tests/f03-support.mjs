import assert from 'node:assert/strict';
export const validEvent = (extra = {}) => ({ name: 'Evento F03', startsAt: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16), location: 'Local F03', capacity: '10', price: '25.00', ...extra });
// Somente fixtures sintéticas; nunca registrar o número enviado nos logs.
export const card = (ending = '0003') => '0'.repeat(12) + ending;
export class Client {
  cookie = '';
  csrf = '';
  async request(path, method = 'GET', data) {
    const response = await fetch('http://127.0.0.1:3000' + path, { method, redirect: 'manual', headers: {
      cookie: this.cookie, ...(data ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
    body: data ? new URLSearchParams(data) : undefined });
    for (const c of response.headers.getSetCookie()) this.cookie = c.split(';')[0];
    const text = await response.text();
    this.csrf = text.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1] || this.csrf;
    return { status: response.status, text, location: response.headers.get('location') };
  }
  async login(who = 'p', custom) {
    await this.request('/login');
    const credentials = custom || { email: who === 'p' ? 'participante@example.test' : `organizador.${who}@example.test`, password: `Catraca-${who.toUpperCase()}-local-2026!` };
    assert.equal((await this.request('/login', 'POST', { _csrf: this.csrf, ...credentials })).status, 303);
    await this.request('/account');
    return this;
  }
  async create(extra = {}, publish = true) {
    const input = validEvent(extra);
    const response = await this.request('/organizer/events', 'POST', { _csrf: this.csrf, ...input });
    assert.equal(response.status, 303);
    const path = response.location, id = path.split('/').at(-1);
    if (publish) assert.equal((await this.request(`${path}/publish`, 'POST', { _csrf: this.csrf })).status, 303);
    return { id, path, input };
  }
  buy(event, ending = '0003', extra = {}) {
    return this.request(`/events/${event.id}/purchases`, 'POST', { _csrf: this.csrf, cardNumber: card(ending), ...extra });
  }
}
