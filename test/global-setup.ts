import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/**
 * Menyiapkan database tes yang bersih: drop + create `TEST_DATABASE_URL`, lalu terapkan ./drizzle.
 * Default: postgres://erp:erp@localhost:5432/erp_test (user harus boleh CREATE DATABASE).
 */
export default async function setup(): Promise<void> {
    const url = new URL(
        process.env.TEST_DATABASE_URL ??
            'postgres://erp:erp@localhost:5432/erp_test',
    );
    const dbName = url.pathname.slice(1);
    if (!/^[a-z0-9_]+$/.test(dbName) || !dbName.includes('test')) {
        throw new Error(`Nama database tes harus mengandung "test": ${dbName}`);
    }

    const adminUrl = new URL(url);
    adminUrl.pathname = '/postgres';
    const admin = new pg.Client({ connectionString: adminUrl.toString() });
    await admin.connect();
    try {
        await admin.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
        await admin.query(`CREATE DATABASE ${dbName}`);
    } finally {
        await admin.end();
    }

    const pool = new pg.Pool({ connectionString: url.toString(), max: 1 });
    try {
        await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
    } finally {
        await pool.end();
    }
}
