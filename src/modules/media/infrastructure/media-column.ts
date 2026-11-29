import { text } from 'drizzle-orm/pg-core';
import { media } from './media.schema.js';

/**
 * Kolom relasi ke media untuk tabel milik modul lain. `restrict`: media yang masih dipakai tidak bisa dihapus.
 *
 *   export const product = pgTable('product', { coverId: mediaIdColumn('cover_id'), ... });
 *
 * Nullable secara bawaan; tambahkan `.notNull()` bila gambar wajib. Ambil URL-nya lewat `MediaReader`.
 */
export const mediaIdColumn = (name: string) =>
    text(name).references(() => media.id, { onDelete: 'restrict' });
