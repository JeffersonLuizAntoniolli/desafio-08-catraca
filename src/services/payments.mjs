export async function processPayment(db, ticketId) {
  // Leitura sem lock apenas para descobrir o evento. Ordem de locks: evento -> ingresso -> job.
  const reference = (await db.query('SELECT event_id FROM tickets WHERE id=$1', [ticketId])).rows[0];
  if (!reference) return false;
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const event = (await client.query('SELECT state FROM events WHERE id=$1 FOR UPDATE', [reference.event_id])).rows[0];
    const ticket = (await client.query('SELECT status FROM tickets WHERE id=$1 FOR UPDATE', [ticketId])).rows[0];
    const job = (await client.query('SELECT *,due_at<=clock_timestamp() AS due FROM payment_jobs WHERE ticket_id=$1 FOR UPDATE', [ticketId])).rows[0];
    let processed = false;
    if (job?.state === 'pending' && job.due) {
      if (event.state === 'published' && ticket.status === 'pending') {
        await client.query('UPDATE tickets SET status=$1 WHERE id=$2', [job.simulated_result, ticketId]);
      }
      await client.query("UPDATE payment_jobs SET state='processed',processed_at=clock_timestamp() WHERE ticket_id=$1", [ticketId]);
      processed = true;
    }
    await client.query('COMMIT');
    return processed;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export async function processDuePayments(db) {
  // Sem SKIP LOCKED no job: bloquear job primeiro inverteria o protocolo global.
  const due = (await db.query("SELECT ticket_id FROM payment_jobs WHERE state='pending' AND due_at<=clock_timestamp() ORDER BY due_at LIMIT 100")).rows;
  for (const { ticket_id } of due) await processPayment(db, ticket_id);
}
