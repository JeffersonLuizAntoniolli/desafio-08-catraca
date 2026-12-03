// Infraestrutura apenas. Nenhuma funcionalidade de produto foi implementada.
import express from 'express';
import pg from 'pg';

const app = express();
app.disable('x-powered-by');
const pool = new pg.Pool({ connectionTimeoutMillis: 2000, query_timeout: 2000 });
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'ready', phase: 'planning', productReady: false });
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'unavailable', productReady: false });
  }
});
app.use((_req, res) => res.status(404).json({ error: 'not_implemented', phase: 'planning' }));
const server = app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  server.close(async () => { await pool.end(); process.exit(0); });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
