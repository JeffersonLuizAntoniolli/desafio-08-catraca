import { listParticipantTickets, purchaseTicket } from '../services/purchases.mjs';
import { page, escape } from './html.mjs';

const labels = { pending: 'Pendente', confirmed: 'Confirmado', declined: 'Recusado', cancelled: 'Cancelado', refunded: 'Estornado' };
export function registerTicketRoutes(app, db, requireUser, csrf) {
  function participant(req, res, next) {
    if (req.session.role !== 'participant') return res.status(403).send(page('Acesso negado', '<p>Compra e ingressos são exclusivos de participantes.</p>', req.session));
    next();
  }
  app.post('/events/:id/purchases', requireUser, participant, csrf, async (req, res) => {
    const result = await purchaseTicket(db, { eventId: req.params.id, cardNumber: req.body?.cardNumber,
      buyerEmail: req.session.email, participantId: req.session.user_id, channel: 'web' });
    if (result.status === 202) return res.redirect(303, `/my-tickets/${result.ticketId}`);
    const message = { 422: 'Informe um cartão simulado de exatamente 16 dígitos.', 404: 'Evento indisponível', 409: 'Ingressos esgotados' }[result.status];
    res.status(result.status).send(page(message, '<p><a href="/">Voltar aos eventos</a></p>', req.session));
  });
  app.use('/my-tickets', requireUser, participant);
  async function show(req, res) {
    const tickets = await listParticipantTickets(db, req.session.user_id, req.params.id ?? null);
    if (req.params.id && !tickets.length) return res.status(404).send(page('Ingresso não encontrado', '', req.session));
    const content = tickets.map(t => `<article><h2>${escape(t.name)}</h2>
      <p>${escape(new Date(t.starts_at).toISOString())} · ${escape(t.location)}</p>
      <p>Status: <strong>${labels[t.status]}</strong></p><p>Código: <code>${escape(t.code)}</code></p>
      <p>Preço na compra: ${escape(new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(t.price_cents / 100))}</p>
      <a href="/my-tickets/${t.id}">Consultar ingresso</a></article>`).join('');
    res.send(page('Meus ingressos', `<p>O pagamento é simulado e assíncrono. Atualize a página para consultar o resultado.</p>
      <p><a href="${req.params.id ? `/my-tickets/${req.params.id}` : '/my-tickets'}">Atualizar status</a> · <a href="/my-tickets">Todos os meus ingressos</a></p>
      ${content || '<p>Você ainda não possui ingressos.</p>'}`, req.session));
  }
  app.get('/my-tickets', show);
  app.get('/my-tickets/:id', show);
}
