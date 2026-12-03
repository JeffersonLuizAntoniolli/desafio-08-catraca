import { readdir, readFile } from 'node:fs/promises';
import { randomUUID, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { hashPassword } from '../services/identity.mjs';
import { pool } from './pool.mjs';

export const seedAccounts = [
  { name: 'Organizador A', email: 'organizador.a@example.test', password: 'Catraca-A-local-2026!', role: 'organizer' },
  { name: 'Organizador B', email: 'organizador.b@example.test', password: 'Catraca-B-local-2026!', role: 'organizer' },
  { name: 'Participante', email: 'participante@example.test', password: 'Catraca-P-local-2026!', role: 'participant' },
];

export async function initializeDatabase(db = pool) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(8001)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations
      (version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    const directory = new URL('./migrations/', import.meta.url);
    for (const filename of (await readdir(directory)).filter(f => f.endsWith('.sql')).sort()) {
      const sql = await readFile(new URL(filename, directory), 'utf8');
      const hash = createHash('sha256').update(sql).digest('hex');
      const { rows } = await client.query('SELECT checksum FROM schema_migrations WHERE version=$1', [filename]);
      if (rows.length) {
        if (rows[0].checksum !== hash) throw new Error(`Migration alterada: ${filename}`);
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)', [filename, hash]);
    }
    for (const account of seedAccounts) {
      const found = await client.query('SELECT id FROM users WHERE email=$1', [account.email]);
      if (found.rows.length) continue;
      await client.query('INSERT INTO users(id,name,email,password_hash,role) VALUES ($1,$2,$3,$4,$5)',
        [randomUUID(), account.name, account.email, await hashPassword(account.password), account.role]);
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await initializeDatabase(); console.log('Migrations e seed verificadas.'); }
  finally { await pool.end(); }
}
