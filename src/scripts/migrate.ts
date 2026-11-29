import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { loadEnv } from '../config/env.js';

/** `pnpm db:migrate` — menerapkan semua file di ./drizzle. Aman dijalankan berulang. */
const env = loadEnv();
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 1 });
try {
    await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
    console.log('Migrasi selesai');
} finally {
    await pool.end();
}
