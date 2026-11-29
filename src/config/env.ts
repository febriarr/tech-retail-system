import { z } from 'zod';

const envSchema = z.object({
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().int().positive().default(3000),
    BETTER_AUTH_SECRET: z.string().min(16),
    BETTER_AUTH_URL: z.url(),
    /** Origin storefront (Next.js) yang boleh memanggil API dengan cookie sesi; pisahkan dengan koma. Kosong = tidak ada. */
    STOREFRONT_ORIGINS: z
        .string()
        .default('')
        .transform((value) =>
            value
                .split(',')
                .map((origin) => origin.trim())
                .filter((origin) => origin.length > 0),
        ),
    /** Umur maksimum cache konfigurasi tenant per instance (pengaman bila invalidasi terlewat). */
    CONFIG_CACHE_TTL_MS: z.coerce.number().int().positive().default(30_000),
    /** Interval polling outbox. 0 = dispatcher otomatis dimatikan (dipakai di test). */
    OUTBOX_POLL_MS: z.coerce.number().int().nonnegative().default(1_000),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    /**
     * Cloudflare R2 (API compatible S3)
     */
    R2_ACCOUNT_ID: z.string().min(1),
    R2_ACCESS_KEY: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    R2_BUCKET: z.string().min(1),
    // Untuk domain
    MEDIA_PUBLIC_BASE_URL: z.url(),
    MEDIA_MAX_BYTES: z.coerce
        .number()
        .int()
        .positive()
        .default(4 * 1024 * 1024),
    // upload yang tidak pernah dikonfirmasi dihapus setelah selang ini
    MEDIA_PENDING_TTL_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(24 * 60 * 60 * 1000),
    // Interval pembersihan upload yatim. 0 = dimatikan (dipakai di test)
    MEDIA_CLEANUP_INTERVAL_MS: z.coerce
        .number()
        .int()
        .nonnegative()
        .default(60 * 60 * 1000),
});

export type Env = z.infer<typeof envSchema>;

export const ENV = Symbol('ENV');

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
    return envSchema.parse(source);
}
