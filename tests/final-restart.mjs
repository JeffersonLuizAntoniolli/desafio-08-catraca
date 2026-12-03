import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import pg from 'pg';
import { Client } from './f03-support.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test');
const db = new pg.Pool(), file = '/tmp/catraca-final-proof.json';
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
try {
  const snapshot = {
    users: digest((await db.query('SELECT id,name,email,password_hash,role FROM users ORDER BY id')).rows),
    events: digest((await db.query('SELECT * FROM events ORDER BY id')).rows),
    tickets: digest((await db.query('SELECT * FROM tickets ORDER BY id')).rows),
    migrations: digest((await db.query('SELECT version,checksum FROM schema_migrations ORDER BY version')).rows),
  };
  if (process.argv[2] === 'prepare') {
    await writeFile(file, JSON.stringify(snapshot), { mode: 0o600 });
    console.log('PASS snapshot: fingerprints de seed/dados preparados sem expor credenciais');
  } else {
    assert.equal(process.argv[2], 'check');
    assert.deepEqual(snapshot, JSON.parse(await readFile(file, 'utf8')));
    for (const who of ['a','b','p']) await new Client().login(who);
    console.log('PASS passo 17: down/up preservou IDs, senhas, eventos, ingressos e migrations; três credenciais seed funcionam');
  }
} finally { await db.end(); }
