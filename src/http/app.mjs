import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { authenticate, createSession, findSession, registerParticipant, validateRegistration } from '../services/identity.mjs';
import { page, authForm, escape } from './html.mjs';
import { eventsRouter, publicEventsHandler } from './events.mjs';
import { registerTicketRoutes } from './tickets.mjs';
import { partnersRouter } from './partners.mjs';

export function createApp(pool) {
  const productReady = JSON.parse(readFileSync(new URL('../../project-state.json', import.meta.url), 'utf8')).productGate === 'passed';
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" });
    next();
  });
  app.get('/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'ready', phase: 'F07', productReady });
    } catch { res.status(503).json({ status: 'unavailable', database: 'unavailable', productReady: false }); }
  });
  app.get('/style.css', (_req, res) => res.sendFile(fileURLToPath(new URL('./style.css', import.meta.url))));
  app.use('/api/partner', partnersRouter(pool));
  app.use(express.urlencoded({ extended: false, limit: '16kb', parameterLimit: 20 }));
  app.use(express.json({ limit: '16kb' }));
  app.use(async (req, _res, next) => { req.session = await findSession(pool, req.headers.cookie); next(); });
  const setCookie = (res, session) => res.cookie('catraca_sid', session.token, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: session.user_id ? 86400000 : 1800000,
  });
  async function ensureFormSession(req, res, next) {
    if (!req.session) { req.session = await createSession(pool); setCookie(res, req.session); }
    next();
  }
  function csrf(req, res, next) {
    const token = req.body?._csrf;
    const originMatches = !req.headers.origin || req.headers.origin === `${req.protocol}://${req.get('host')}`;
    if (!originMatches || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)
      || !req.session || !timingSafeEqual(Buffer.from(token), Buffer.from(req.session.csrf))) {
      return res.status(403).send(page('Formulário inválido', '<p>Recarregue a página e tente novamente.</p>', req.session));
    }
    next();
  }
  function requireUser(req, res, next) {
    if (!req.session?.user_id) return res.status(401).send(page('Autenticação necessária', '<p><a href="/login">Entre para continuar.</a></p>'));
    next();
  }
  function requireOrganizer(req, res, next) {
    if (req.session.role !== 'organizer') return res.status(403).send(page('Acesso negado', '<p>Área exclusiva de organizadores.</p>', req.session));
    next();
  }
  app.get('/', publicEventsHandler(pool));
  app.get('/register', ensureFormSession, (req, res) => res.send(authForm('register', req.session)));
  app.post('/register', csrf, async (req, res) => {
    const input = validateRegistration(req.body);
    if (!input) return res.status(422).send(authForm('register', req.session, 'Informe nome, e-mail válido e senha de 8 a 128 caracteres. Cadastro público é somente de participante.'));
    const created = await registerParticipant(pool, input);
    if (!created) return res.status(409).send(authForm('register', req.session, 'E-mail já cadastrado.'));
    res.redirect(303, '/login?registered=1');
  });
  app.get('/login', ensureFormSession, (req, res) => res.send(authForm('login', req.session,
    req.query.registered === '1' ? 'Conta criada. Entre com seu e-mail e senha.' : '')));
  app.post('/login', csrf, async (req, res) => {
    const userId = await authenticate(pool, req.body);
    if (!userId) return res.status(401).send(authForm('login', req.session, 'E-mail ou senha inválidos.'));
    const session = await createSession(pool, userId, req.session.token_hash);
    setCookie(res, session);
    res.redirect(303, '/account');
  });
  app.get('/account', requireUser, (req, res) => res.send(page('Minha conta',
    `<p>Nome: ${escape(req.session.name)}</p><p>E-mail: ${escape(req.session.email)}</p>
    <p>Perfil: ${req.session.role === 'organizer' ? 'Organizador' : 'Participante'}</p>`, req.session)));
  app.post('/logout', requireUser, csrf, async (req, res) => {
    await pool.query('DELETE FROM sessions WHERE token_hash=$1', [req.session.token_hash]);
    res.clearCookie('catraca_sid', { httpOnly: true, sameSite: 'lax', path: '/' });
    res.redirect(303, '/login');
  });
  // Guarda aplica-se a todo o namespace, inclusive rotas de futuras features.
  app.use('/organizer', requireUser, requireOrganizer);
  app.get('/organizer', (req, res) => res.send(page('Área do organizador',
    `<p>Bem-vindo, ${escape(req.session.name)}.</p><p><a href="/organizer/events">Meus eventos</a></p>`, req.session)));
  app.use('/organizer/events', eventsRouter(pool, csrf));
  registerTicketRoutes(app, pool, requireUser, csrf);
  app.use((_req, res) => res.status(404).json({ error: 'not_implemented', phase: 'F07' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_request' });
    if (error.type === 'entity.too.large' || error.type === 'parameters.too.many') return res.status(413).json({ error: 'invalid_request' });
    console.error('Falha HTTP:', error.code || error.name);
    res.status(503).send(page('Serviço indisponível', '<p>Tente novamente em instantes.</p>'));
  });
  return app;
}
