import { randomUUID } from 'node:crypto';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function validateEvent(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  if (!name || name.length > 200 || !location || location.length > 300) return null;
  // datetime-local é interpretado como UTC explicitamente na interface.
  if (typeof body.startsAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(body.startsAt)) return null;
  const normalized = body.startsAt.length === 16 ? `${body.startsAt}:00` : body.startsAt;
  const startsAt = new Date(`${normalized}Z`);
  if (!Number.isFinite(startsAt.getTime()) || startsAt.toISOString().slice(0, 19) !== normalized || startsAt.getTime() <= Date.now()) return null;
  if (typeof body.capacity !== 'string' || !/^\d+$/.test(body.capacity)) return null;
  const capacity = Number(body.capacity);
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 2147483647) return null;
  if (typeof body.price !== 'string' || !/^\d+(?:[.,]\d{1,2})?$/.test(body.price)) return null;
  const [whole, fraction = ''] = body.price.replace(',', '.').split('.');
  const priceCents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(priceCents) || priceCents < 1 || priceCents > 2147483647) return null;
  return { name, location, startsAt, capacity, priceCents };
}

export async function createEvent(db, ownerId, body) {
  const input = validateEvent(body);
  if (!input) return { status: 422 };
  const { rows } = await db.query(`INSERT INTO events (id,owner_id,name,starts_at,location,capacity,price_cents,state)
    VALUES ($1,$2,$3,$4,$5,$6,$7,'draft') RETURNING id`,
  [randomUUID(), ownerId, input.name, input.startsAt, input.location, input.capacity, input.priceCents]);
  return { status: 303, id: rows[0].id };
}

export async function listOwnedEvents(db, ownerId) {
  return (await db.query('SELECT * FROM events WHERE owner_id=$1 ORDER BY starts_at,id', [ownerId])).rows;
}
export async function getOwnedEvent(db, ownerId, id) {
  if (!uuid.test(id)) return null;
  // Evento e agregados no mesmo snapshot SQL, inclusive durante cancelamento.
  return (await db.query(`SELECT e.*,m.confirmed,m.pending,m.check_ins,m.refunded,m.revenue_cents,
    CASE WHEN e.state='cancelled' THEN 0 ELSE e.capacity-m.confirmed-m.pending END AS available
    FROM events e CROSS JOIN LATERAL (
      SELECT count(*) FILTER (WHERE status='confirmed') AS confirmed,
        count(*) FILTER (WHERE status='pending') AS pending,
        count(*) FILTER (WHERE status='confirmed' AND checked_in_at IS NOT NULL) AS check_ins,
        count(*) FILTER (WHERE status='refunded') AS refunded,
        COALESCE(sum(price_cents) FILTER (WHERE status='confirmed'),0) AS revenue_cents
      FROM tickets WHERE event_id=e.id
    ) m WHERE e.id=$1 AND e.owner_id=$2`, [id, ownerId])).rows[0] || null;
}
export async function listPublishedEvents(db) {
  return (await db.query(`SELECT e.id,e.name,e.starts_at,e.location,e.capacity,e.price_cents,
    e.capacity-(SELECT count(*) FROM tickets t WHERE t.event_id=e.id AND t.status IN ('pending','confirmed'))::int AS available
    FROM events e WHERE e.state='published' ORDER BY e.starts_at,e.id`)).rows;
}

// Todos os escritores futuros da ocupação devem usar a mesma ordem: evento -> ingresso -> job.
async function mutateOwnedEvent(db, ownerId, id, operation) {
  if (!uuid.test(id)) return { status: 404 };
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const event = (await client.query('SELECT * FROM events WHERE id=$1 AND owner_id=$2 FOR UPDATE', [id, ownerId])).rows[0];
    let result;
    if (!event) result = { status: 404 };
    else if (event.state === 'cancelled') result = { status: 409 };
    else result = await operation(client, event);
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export function updateEvent(db, ownerId, id, body) {
  return mutateOwnedEvent(db, ownerId, id, async (client) => {
    const input = validateEvent(body);
    if (!input) return { status: 422 };
    const occupied = Number((await client.query("SELECT count(*) FROM tickets WHERE event_id=$1 AND status IN ('pending','confirmed')", [id])).rows[0].count);
    if (input.capacity < occupied) return { status: 409, error: 'capacity_below_occupied' };
    await client.query(`UPDATE events SET name=$1,starts_at=$2,location=$3,capacity=$4,price_cents=$5 WHERE id=$6`,
      [input.name, input.startsAt, input.location, input.capacity, input.priceCents, id]);
    return { status: 303, id };
  });
}
export function publishEvent(db, ownerId, id) {
  return mutateOwnedEvent(db, ownerId, id, async (client) => {
    await client.query("UPDATE events SET state='published' WHERE id=$1", [id]);
    return { status: 303, id };
  });
}
