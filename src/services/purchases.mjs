import { randomUUID } from 'node:crypto';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function purchaseTicket(db, { eventId, cardNumber, buyerEmail, participantId = null, channel }) {
  if (typeof cardNumber !== 'string' || !/^\d{16}$/.test(cardNumber)
    || typeof buyerEmail !== 'string' || buyerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)
    || !['web','partner'].includes(channel)
    || (channel === 'web' ? !uuid.test(participantId) : participantId !== null)) return { status: 422, error: 'invalid_input' };
  if (!uuid.test(eventId)) return { status: 404, error: 'event_not_found' };
  const ending = cardNumber.slice(-4);
  const seconds = ['0003','0004'].includes(ending) ? 35 : 3;
  const outcome = ['0001','0003'].includes(ending) ? 'confirmed' : 'declined';
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const event = (await client.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [eventId])).rows[0];
    let result;
    if (!event || event.state !== 'published') result = { status: 404, error: 'event_not_found' };
    else {
      // Consulta posterior ao lock: enxerga o commit da reserva concorrente anterior.
      const occupied = Number((await client.query("SELECT count(*) FROM tickets WHERE event_id=$1 AND status IN ('pending','confirmed')", [eventId])).rows[0].count);
      if (occupied >= event.capacity) result = { status: 409, error: 'sold_out' };
      else {
        const id = randomUUID(), code = randomUUID();
        await client.query(`INSERT INTO tickets(id,event_id,buyer_email,participant_id,channel,code,price_cents)
          VALUES($1,$2,$3,$4,$5,$6,$7)`, [id, eventId, buyerEmail.trim().toLowerCase(), participantId, channel, code, event.price_cents]);
        // Agenda e ingresso atômicos. Nenhum número completo ou final de cartão é persistido.
        await client.query(`INSERT INTO payment_jobs(ticket_id,due_at,simulated_result)
          SELECT id,created_at + $2 * interval '1 second',$3 FROM tickets WHERE id=$1`, [id, seconds, outcome]);
        result = { status: 202, ticketId: id, code, ticketStatus: 'pending' };
      }
    }
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export async function listParticipantTickets(db, participantId, id = null) {
  if (id !== null && !uuid.test(id)) return [];
  return (await db.query(`SELECT t.id,t.code,t.status,t.price_cents,t.created_at,e.name,e.starts_at,e.location
    FROM tickets t JOIN events e ON e.id=t.event_id
    WHERE t.participant_id=$1 AND ($2::uuid IS NULL OR t.id=$2)
    ORDER BY t.created_at DESC,t.id`, [participantId, id])).rows;
}
