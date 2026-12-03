const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function cancelEvent(db, ownerId, eventId) {
  if (!uuid.test(eventId)) return { status: 404 };
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    // Mesmo protocolo de compra, gateway e check-in: evento -> ingressos -> jobs.
    const event = (await client.query('SELECT state FROM events WHERE id=$1 AND owner_id=$2 FOR UPDATE', [eventId, ownerId])).rows[0];
    let result;
    if (!event) result = { status: 404 };
    else if (event.state === 'draft') result = { status: 409, error: 'event_not_published' };
    else {
      if (event.state === 'published') {
        await client.query('SELECT id FROM tickets WHERE event_id=$1 ORDER BY id FOR UPDATE', [eventId]);
        await client.query("UPDATE events SET state='cancelled' WHERE id=$1", [eventId]);
        await client.query(`UPDATE tickets SET status=CASE WHEN status='confirmed' THEN 'refunded' ELSE 'cancelled' END
          WHERE event_id=$1 AND status IN ('confirmed','pending')`, [eventId]);
        await client.query(`UPDATE payment_jobs j SET state='processed',processed_at=clock_timestamp()
          FROM tickets t WHERE t.id=j.ticket_id AND t.event_id=$1 AND j.state='pending'`, [eventId]);
      }
      // Repetir um cancelamento já concluído não reescreve histórico/timestamps.
      result = { status: 303, id: eventId };
    }
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
