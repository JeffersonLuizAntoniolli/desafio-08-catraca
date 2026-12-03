import pg from 'pg';
export const pool = new pg.Pool({ connectionTimeoutMillis: 2000, query_timeout: 5000 });
