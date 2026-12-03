const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function checkInTicket(db, ownerId, eventId, code) {
  if (!uuid.test(eventId)) return { status: 404 };
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    // Autoridade e lock do evento precedem qualquer leitura de ingresso.
    const event = (await client.query('SELECT state FROM events WHERE id=$1 AND owner_id=$2 FOR UPDATE', [eventId, ownerId])).rows[0];
    let result = { status: 404 };
    if (event) {
      const ticket = typeof code === 'string' && code.length > 0
        ? (await client.query('SELECT id,status,checked_in_at FROM tickets WHERE event_id=$1 AND code=$2 FOR UPDATE', [eventId, code])).rows[0]
        : null;
      // R10: a ordem é parte do contrato, inclusive em evento cancelado.
      let message;
      if (!ticket) message = 'Ingresso inválido para este evento';
      else if (event.state === 'cancelled') message = 'Evento cancelado';
      else if (ticket.status !== 'confirmed') message = 'Ingresso não confirmado';
      else if (ticket.checked_in_at) message = 'Ingresso já utilizado';
      else {
        await client.query('UPDATE tickets SET checked_in_at=clock_timestamp() WHERE id=$1', [ticket.id]);
        message = 'Entrada liberada';
      }
      result = { status: 200, message };
    }
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
