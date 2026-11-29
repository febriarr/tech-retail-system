import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/**
 * Menyiapkan database tes yang bersih: drop + create, lalu terapkan ./drizzle.
 * Dipakai `global-setup` untuk database utama dan spec yang butuh database sendiri (mis. media).
 */
export async function provisionDatabase(databaseUrl: string): Promise<void> {
    const url = new URL(databaseUrl);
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
