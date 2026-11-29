import type { Db } from '../../../../database/db.js';
import { createAuth } from './auth.js';

/**
 * Hanya dipakai `pnpm auth:generate` (Better Auth CLI) untuk membangkitkan auth.schema.ts.
 * Tidak pernah terhubung ke database, jadi `db` cukup stub.
 */
export const auth = createAuth({
    db: {} as Db,
    env: {
        BETTER_AUTH_SECRET: 'cli-generate-only-secret',
        BETTER_AUTH_URL: 'http://localhost:3000',
        STOREFRONT_ORIGINS: [],
    },
});
