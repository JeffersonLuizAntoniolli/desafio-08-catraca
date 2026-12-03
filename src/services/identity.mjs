import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const scryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const normalizeEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64, scryptOptions);
  return `scrypt:${salt}:${key.toString('hex')}`;
}
export async function verifyPassword(password, encoded) {
  const [type, salt, hash] = encoded.split(':');
  if (type !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false;
  const actual = await derive(password, salt, 64, scryptOptions);
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}

export function validateRegistration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128
    || Object.hasOwn(body, 'role')) return null;
  return { name, email, password: body.password };
}

export async function registerParticipant(db, input) {
  const encoded = await hashPassword(input.password);
  const result = await db.query(`INSERT INTO users (id, name, email, password_hash, role)
    VALUES ($1,$2,$3,$4,'participant') ON CONFLICT (email) DO NOTHING RETURNING id`,
  [randomUUID(), input.name, input.email, encoded]);
  return result.rows[0] || null;
}

// Formato válido de custo constante para usuário ausente; não é senha de conta.
const dummyHash = `scrypt:${'0'.repeat(32)}:${'0'.repeat(128)}`;
export async function authenticate(db, body) {
  const email = normalizeEmail(body?.email);
  if (!email || email.length > 254 || typeof body?.password !== 'string'
    || !body.password.length || body.password.length > 128) return null;
  const { rows } = await db.query('SELECT id, password_hash FROM users WHERE email=$1', [email]);
  const user = rows[0];
  const valid = await verifyPassword(body.password, user?.password_hash || dummyHash);
  return user && valid ? user.id : null;
}

export async function createSession(db, userId = null, previousHash = null) {
  const token = randomBytes(32).toString('hex');
  const csrf = randomBytes(32).toString('hex');
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM sessions WHERE expires_at <= now() OR token_hash=$1', [previousHash]);
    const { rows } = await client.query(`INSERT INTO sessions (token_hash,user_id,csrf,expires_at)
      VALUES ($1,$2,$3,now() + $4::interval) RETURNING token_hash,csrf,user_id`,
    [digest(token), userId, csrf, userId ? '24 hours' : '30 minutes']);
    await client.query('COMMIT');
    return { token, ...rows[0] };
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export async function findSession(db, cookie = '') {
  const token = cookie.split(';').map(v => v.trim()).find(v => v.startsWith('catraca_sid='))?.slice(12);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { rows } = await db.query(`SELECT s.token_hash, s.csrf, s.user_id, u.name, u.email, u.role
    FROM sessions s LEFT JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=$1 AND s.expires_at>now()`, [digest(token)]);
  return rows[0] || null;
}
