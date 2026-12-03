import { Router } from 'express';
import { createEvent, getOwnedEvent, listOwnedEvents, listPublishedEvents, publishEvent, updateEvent } from '../services/events.mjs';
import { checkInTicket } from '../services/check-in.mjs';
import { cancelEvent } from '../services/cancellation.mjs';
import { page, csrfField, escape } from './html.mjs';

const money = (cents) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const dateText = (value) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value)) + ' UTC';
const stateLabel = (state) => ({ draft: 'Rascunho', published: 'Publicado', cancelled: 'Cancelado' })[state];
const validationMessage = 'Informe nome, local, data futura válida, lotação inteira de pelo menos 1 e preço positivo com até duas casas decimais.';

function fields(event = {}) {
  const starts = event.starts_at ? new Date(event.starts_at).toISOString().slice(0, 19) : '';
  return `<label for="name">Nome do evento</label><input id="name" name="name" maxlength="200" required value="${escape(event.name)}">
    <label for="startsAt">Data e hora de início (UTC)</label><input id="startsAt" name="startsAt" type="datetime-local" step="1" required value="${escape(starts)}">
    <label for="location">Local</label><input id="location" name="location" maxlength="300" required value="${escape(event.location)}">
    <label for="capacity">Lotação</label><input id="capacity" name="capacity" type="number" min="1" max="2147483647" step="1" required value="${escape(event.capacity)}">
    <label for="price">Preço em reais</label><input id="price" name="price" type="number" min="0.01" max="21474836.47" step="0.01" required value="${event.price_cents ? (event.price_cents / 100).toFixed(2) : ''}">`;
}

export function publicEventsHandler(db) {
  return async (req, res) => {
    const events = await listPublishedEvents(db);
    const content = events.length ? events.map(e => `<article><h2>${escape(e.name)}</h2>
      <p>${escape(dateText(e.starts_at))} · ${escape(e.location)}</p>
      <p>Preço: ${escape(money(e.price_cents))} · Lotação: ${e.capacity} · Vagas disponíveis: ${e.available}</p>
      ${e.available <= 0 ? '<p>Ingressos esgotados</p>' : req.session?.role === 'participant' ?
        `<form method="post" action="/events/${e.id}/purchases">${csrfField(req.session)}
        <label for="card-${e.id}">Cartão simulado (16 dígitos)</label><input id="card-${e.id}" name="cardNumber" inputmode="numeric" pattern="[0-9]{16}" minlength="16" maxlength="16" autocomplete="off" required>
        <p>Somente simulação: finais 0001/0003 aprovam; 0002/0004 e outros recusam. Não use cartão real.</p>
        <button type="submit">Comprar ingresso</button></form>` : '<p>Entre como participante para comprar.</p>'}</article>`).join('') : '<p>Nenhum evento publicado.</p>';
    res.send(page('Eventos', content, req.session));
  };
}

export function eventsRouter(db, csrf) {
  const router = Router();
  async function index(req, res, status = 200, error = '') {
    const events = await listOwnedEvents(db, req.session.user_id);
    const list = events.length ? `<ul>${events.map(e => `<li><a href="/organizer/events/${e.id}">${escape(e.name)}</a> — ${stateLabel(e.state)}</li>`).join('')}</ul>` : '<p>Você ainda não criou eventos.</p>';
    res.status(status).send(page('Meus eventos', `${list}<h2>Criar evento</h2>
      ${error ? `<p role="alert">${escape(error)}</p>` : ''}
      <form method="post" action="/organizer/events">${csrfField(req.session)}${fields()}<button type="submit">Criar rascunho</button></form>`, req.session));
  }
  function unavailable(req, res, status) {
    return res.status(status).send(page(status === 404 ? 'Evento não encontrado' : 'Evento cancelado',
      '<p>Operação indisponível.</p>', req.session));
  }
  async function management(req, res, status = 200, error = '', checkInMessage = '') {
    const event = await getOwnedEvent(db, req.session.user_id, req.params.id);
    if (!event) return unavailable(req, res, 404);
    const path = `/organizer/events/${event.id}`;
    const editing = event.state === 'cancelled' ? '<p>Evento cancelado.</p>' :
      `<form method="post" action="${path}">${csrfField(req.session)}${fields(event)}<button type="submit">Salvar alterações</button></form>
       ${event.state === 'draft' ? `<form method="post" action="${path}/publish">${csrfField(req.session)}<button type="submit">Publicar evento</button></form>` : ''}`;
    const checkIn = `<section aria-labelledby="check-in-title"><h2 id="check-in-title">Check-in</h2>
      ${checkInMessage ? `<p role="status">${escape(checkInMessage)}</p>` : ''}
      ${event.state === 'cancelled' ? '<p>Evento cancelado</p>' : `<form method="post" action="${path}/check-in">${csrfField(req.session)}
        <label for="code">Código do ingresso</label><input id="code" name="code" autocomplete="off" required>
        <button type="submit">Fazer check-in</button></form>`}</section>`;
    const cancellation = event.state === 'published' ? `<section aria-labelledby="cancel-title"><h2 id="cancel-title">Cancelamento</h2>
      <p>Esta ação é irreversível. Ingressos confirmados serão estornados e pendentes serão cancelados.</p>
      <form method="post" action="${path}/cancel">${csrfField(req.session)}<button type="submit">Cancelar evento</button></form></section>` : '';
    const revenue = BigInt(event.revenue_cents);
    const revenueText = `R$ ${new Intl.NumberFormat('pt-BR').format(revenue / 100n)},${String(revenue % 100n).padStart(2, '0')}`;
    const metrics = [
      ['confirmed','Confirmados',event.confirmed,event.confirmed],
      ['pending','Pendentes',event.pending,event.pending],
      ['check-ins','Check-ins',event.check_ins,event.check_ins],
      ['available','Vagas disponíveis',event.available,event.available],
      ['revenue-cents','Receita',event.revenue_cents,revenueText],
      ['refunded','Estornados',event.refunded,event.refunded],
    ];
    const dashboard = `<section aria-labelledby="dashboard-title"><h2 id="dashboard-title">Painel do evento</h2>
      ${metrics.map(([key,label,value,text]) => `<p data-metric="${key}" data-value="${escape(value)}">${label}: ${escape(text)}</p>`).join('')}
      <p><a href="${path}">Atualizar painel</a></p></section>`;
    res.status(status).send(page('Gerenciar evento', `<p><a href="/organizer/events">Meus eventos</a></p>
      <h2>${escape(event.name)}</h2><p>Estado: ${stateLabel(event.state)}</p>
      ${dashboard}${error ? `<p role="alert">${escape(error)}</p>` : ''}${editing}${checkIn}${cancellation}`, req.session));
  }
  router.get('/', (req, res) => index(req, res));
  router.post('/', csrf, async (req, res) => {
    const result = await createEvent(db, req.session.user_id, req.body);
    if (result.status === 422) return index(req, res, 422, validationMessage);
    res.redirect(303, `/organizer/events/${result.id}`);
  });
  router.get('/:id', (req, res) => management(req, res));
  router.post('/:id', csrf, async (req, res) => {
    const result = await updateEvent(db, req.session.user_id, req.params.id, req.body);
    if (result.status === 422) return management(req, res, 422, validationMessage);
    if (result.error === 'capacity_below_occupied') return management(req, res, 409, 'Lotação não pode ser menor que as vagas ocupadas.');
    if (result.status !== 303) return unavailable(req, res, result.status);
    res.redirect(303, `/organizer/events/${result.id}`);
  });
  router.post('/:id/publish', csrf, async (req, res) => {
    const result = await publishEvent(db, req.session.user_id, req.params.id);
    if (result.status !== 303) return unavailable(req, res, result.status);
    res.redirect(303, `/organizer/events/${result.id}`);
  });
  router.post('/:id/check-in', csrf, async (req, res) => {
    const result = await checkInTicket(db, req.session.user_id, req.params.id, req.body?.code);
    if (result.status !== 200) return unavailable(req, res, result.status);
    return management(req, res, 200, '', result.message);
  });
  router.post('/:id/cancel', csrf, async (req, res) => {
    const result = await cancelEvent(db, req.session.user_id, req.params.id);
    if (result.error === 'event_not_published') return management(req, res, 409, 'Somente eventos publicados podem ser cancelados.');
    if (result.status !== 303) return unavailable(req, res, result.status);
    res.redirect(303, `/organizer/events/${result.id}`);
  });
  return router;
}
