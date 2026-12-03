import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pool } from '../src/db/pool.mjs';

assert.equal(process.env.PGDATABASE, 'catraca_test');
const base = 'http://127.0.0.1:3000';
const proofFile = '/tmp/catraca-f01-restart.json';
const request = (path, options) => fetch(base + path, { redirect: 'manual', ...options });
try {
  const { rows } = await pool.query('SELECT id,email,password_hash,role FROM users ORDER BY email');
  const fingerprint = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  if (process.argv[2] === 'prepare') {
    const form = await request('/login');
    const cookie = form.headers.getSetCookie()[0].split(';')[0];
    const csrf = (await form.text()).match(/name="_csrf" value="([a-f0-9]{64})"/)[1];
    const login = await request('/login', { method: 'POST', headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ _csrf: csrf, email: 'participante@example.test', password: 'Catraca-P-local-2026!' }) });
    assert.equal(login.status, 303);
    await writeFile(proofFile, JSON.stringify({ cookie: login.headers.getSetCookie()[0].split(';')[0], fingerprint }), { mode: 0o600 });
    console.log('AC01-02: prova de sessão e seed preparada sem expor credenciais.');
  } else if (process.argv[2] === 'check') {
    const saved = JSON.parse(await readFile(proofFile, 'utf8'));
    assert.equal(saved.fingerprint, fingerprint, 'Reinício não deve alterar usuários/IDs/senhas');
    const account = await request('/account', { headers: { cookie: saved.cookie } });
    assert.equal(account.status, 200);
    assert.match(await account.text(), /Participante/);
    await unlink(proofFile);
    console.log('PASS AC01-02: reinício preservou contas, senhas e sessão persistida.');
  } else throw new Error('Use prepare ou check');
} finally { await pool.end(); }
