import { text } from 'drizzle-orm/pg-core';
import { variant } from './variant.schema.js';

/**
 * Kolom relasi ke varian untuk tabel milik modul lain (item penjualan, stok, ...). `restrict`: varian yang
 * sudah dipakai tidak bisa dihapus (nonaktifkan saja). Harga/berat dibaca lewat `CatalogReader`.
 *
 *   export const saleItem = pgTable('sale_item', { variantId: variantIdColumn('variant_id').notNull() });
 */
export const variantIdColumn = (name: string) =>
    text(name).references(() => variant.id, { onDelete: 'restrict' });
