import { pool } from './db/pool.mjs';
import { initializeDatabase } from './db/setup.mjs';
import { createApp } from './http/app.mjs';

await initializeDatabase();
const app = createApp(pool);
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
