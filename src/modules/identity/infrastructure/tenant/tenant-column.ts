import { text } from 'drizzle-orm/pg-core';
import { organization } from '../auth/auth.schema.js';

/**
 * Kolom outlet untuk tabel milik modul lain (katalog harga, stok, penjualan, ...):
 *
 *   export const stock = pgTable('stock', { id: ..., outletId: outletIdColumn(), ... });
 *
 * Filter selalu dengan `TenantContext.outletId`, jangan dari input client.
 */
export const outletIdColumn = () =>
    text('outlet_id')
        .notNull()
        .references(() => organization.id, { onDelete: 'restrict' });
