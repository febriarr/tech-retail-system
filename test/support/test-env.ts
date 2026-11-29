import type { Env } from '../../src/config/env.js';

export const testEnv: Env = {
    DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgres://erp:erp@localhost:5432/erp_test',
    PORT: 0,
    BETTER_AUTH_SECRET: 'e2e-test-secret-e2e-test-secret-1234',
    BETTER_AUTH_URL: 'http://localhost:3000',
    CONFIG_CACHE_TTL_MS: 30_000,
    STOREFRONT_ORIGINS: ['http://localhost:3001'],
    OUTBOX_POLL_MS: 0,
    DB_POOL_MAX: 5,
    R2_ACCOUNT_ID: 'test-account',
    R2_ACCESS_KEY: 'test-access-key',
    R2_SECRET_ACCESS_KEY: 'test-secret-key',
    R2_BUCKET: 'test-bucket',
    MEDIA_PUBLIC_BASE_URL: 'https://cdn.toko.test',
    MEDIA_MAX_BYTES: 4 * 1024 * 1024,
    MEDIA_PENDING_TTL_MS: 60 * 60 * 1000,
    MEDIA_CLEANUP_INTERVAL_MS: 0,
};
