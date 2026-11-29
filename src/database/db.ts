import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type * as schema from './schema.js';

export type Db = NodePgDatabase<typeof schema>;
/** Handle transaksi dari `db.transaction(async (tx) => ...)`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
/** Semua repository menerima keduanya, sehingga bisa dipakai di dalam maupun di luar transaksi. */
export type DbExecutor = Db | Tx;

export const DB = Symbol('DB');
export const PG_POOL = Symbol('PG_POOL');

/** Kode error Postgres yang kita tangani secara eksplisit. */
export const PG_UNIQUE_VIOLATION = '23505';
export const PG_FOREIGN_KEY_VIOLATION = '23503';
export const PG_CHECK_VIOLATION = '23514';

export function pgErrorCode(error: unknown): string | undefined {
    // drizzle membungkus error driver dalam `cause`
    let current: unknown = error;
    for (
        let depth = 0;
        depth < 3 && typeof current === 'object' && current !== null;
        depth++
    ) {
        if ('code' in current && typeof current.code === 'string')
            return current.code;
        current = 'cause' in current ? current.cause : undefined;
    }
    return undefined;
}

/** Detail pelanggaran unik: nama constraint (mis. `variant_sku_unique`) dan nilai kembarnya, bila driver menyertakan. */
export function pgUniqueViolation(error: unknown): {
    constraint?: string;
    value?: string;
} {
    let current: unknown = error;
    for (
        let depth = 0;
        depth < 3 && typeof current === 'object' && current !== null;
        depth++
    ) {
        if ('code' in current && current.code === PG_UNIQUE_VIOLATION) {
            const constraint =
                'constraint' in current &&
                typeof current.constraint === 'string'
                    ? current.constraint
                    : undefined;
            const detail =
                'detail' in current && typeof current.detail === 'string'
                    ? current.detail
                    : '';
            const value = /=\((.*)\) already exists/.exec(detail)?.[1];
            return {
                ...(constraint && { constraint }),
                ...(value && { value }),
            };
        }
        current = 'cause' in current ? current.cause : undefined;
    }
    return {};
}
