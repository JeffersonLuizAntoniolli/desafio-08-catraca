import assert from 'node:assert/strict';
import { writeFile, readFile, unlink } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { Client } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test');
const db = new pg.Pool();
const file = '/tmp/catraca-f03-restart.json';
try {
  if (process.argv[2] === 'prepare') {
    const a = await new Client().login('a'), p = await new Client().login();
    const event = await a.create({ name: 'Recuperação F03', capacity: '1' });
    const response = await p.buy(event, '0001'); assert.equal(response.status, 303);
    const id = response.location.split('/').at(-1);
    await delay(3500);
    const row = (await db.query('SELECT t.status,j.state,j.due_at<clock_timestamp() AS overdue FROM tickets t JOIN payment_jobs j ON t.id=j.ticket_id WHERE t.id=$1', [id])).rows[0];
    assert.deepEqual(row, { status: 'pending', state: 'pending', overdue: true });
    await writeFile(file, JSON.stringify({ id, eventId: event.id }), { mode: 0o600 });
    console.log('PASS recuperação: compra retorna e job vencido permanece persistido com worker parado');
  } else if (process.argv[2] === 'check') {
    const { id, eventId } = JSON.parse(await readFile(file, 'utf8'));
    let row;
    for (let i = 0; i < 50; i++) {
      row = (await db.query('SELECT t.status,j.state FROM tickets t JOIN payment_jobs j ON t.id=j.ticket_id WHERE t.id=$1', [id])).rows[0];
      if (row.status === 'confirmed') break;
      await delay(100);
    }
    assert.deepEqual(row, { status: 'confirmed', state: 'processed' });
    assert.equal((await db.query('SELECT count(*) FROM tickets WHERE event_id=$1', [eventId])).rows[0].count, '1');
    await unlink(file);
    console.log('PASS recuperação: após reinício web/worker, mesmo ingresso confirmado uma única vez');
  } else throw new Error('Use prepare ou check');
} finally { await db.end(); }
