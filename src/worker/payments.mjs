import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { pool } from '../db/pool.mjs';
import { processDuePayments } from '../services/payments.mjs';

let stopping = false, lastSuccess = 0;
const health = createServer((_req, res) => {
  const healthy = !stopping && Date.now() - lastSuccess < 10000;
  res.writeHead(healthy ? 200 : 503, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable', worker: 'payments' }));
});
health.listen(3001, '0.0.0.0');
function stop() { stopping = true; health.close(); }
process.on('SIGTERM', stop); process.on('SIGINT', stop);
while (!stopping) {
  try { await processDuePayments(pool); lastSuccess = Date.now(); }
  catch (error) { console.error('Falha no worker:', error.code || error.name); }
  if (!stopping) await delay(100);
}
await pool.end();
