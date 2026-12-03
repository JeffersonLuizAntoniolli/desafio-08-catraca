import { Router, json } from 'express';
import { listPublishedEvents } from '../services/events.mjs';
import { purchaseTicket } from '../services/purchases.mjs';

// Chave pública de demonstração local, conforme o contrato do MVP.
const partnerKey = 'catraca-partner-local-only';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function partnersRouter(db) {
  const router = Router();
  // Montado antes dos parsers da UI: autenticação sempre precede JSON inválido.
  router.use((req, res, next) => {
    if (req.get('X-Api-Key') !== partnerKey) return res.status(401).json({ error: 'unauthorized' });
    next();
  });
  router.get('/events', async (_req, res) => {
    const events = await listPublishedEvents(db);
    res.json(events.map(event => ({ id: event.id, name: event.name, startsAt: event.starts_at,
      priceCents: event.price_cents, availableSeats: event.available })));
  });
  router.post('/events/:eventId/purchases', json({ limit: '16kb' }), async (req, res) => {
    if (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(422).json({ error: 'invalid_request' });
    }
    const result = await purchaseTicket(db, { eventId: req.params.eventId,
      buyerEmail: req.body.buyerEmail, cardNumber: req.body.cardNumber, channel: 'partner' });
    if (result.status !== 202) {
      const errors = { invalid_input: 'invalid_request', event_not_found: 'event_not_available', sold_out: 'sold_out' };
      return res.status(result.status).json({ error: errors[result.error] });
    }
    res.status(202).json({ ticketId: result.ticketId, code: result.code, status: result.ticketStatus });
  });
  router.get('/tickets/:ticketId', async (req, res) => {
    const ticket = uuid.test(req.params.ticketId) ? (await db.query(
      'SELECT id,code,event_id,status,checked_in_at FROM tickets WHERE id=$1', [req.params.ticketId])).rows[0] : null;
    if (!ticket) return res.status(404).json({ error: 'ticket_not_found' });
    res.json({ ticketId: ticket.id, code: ticket.code, eventId: ticket.event_id,
      status: ticket.status, checkedIn: ticket.checked_in_at !== null });
  });
  router.use((error, _req, res, next) => {
    if (error.type?.startsWith('entity.') || ['encoding.unsupported', 'charset.unsupported', 'request.aborted', 'request.size.invalid'].includes(error.type)) {
      return res.status(422).json({ error: 'invalid_request' });
    }
    next(error);
  });
  return router;
}
