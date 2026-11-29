import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export type MediaStatus = 'pending' | 'ready';

/**
 * Satu baris = satu berkas gambar di R2. Yang disimpan hanya PATH (`key`), bukan URL: domain bisa diganti
 * tanpa migrasi data, URL lengkap dibentuk `MediaUrlService`.
 *
 *  - `pending`: tiket upload sudah dibuat, berkas belum dikonfirmasi. Dibersihkan `MediaCleanupService`.
 *  - `ready`: berkas sudah terverifikasi sebagai WebP sah; `width`/`height` terisi dari header berkas.
 *
 * Waktu memakai `timestamptz`: dibandingkan dengan `Date` dari aplikasi (umur upload), jadi tidak boleh bergantung
 * pada timezone sesi database.
 *
 * Media bersifat company-wide (tidak punya outlet) dan tidak pernah ditimpa: ganti gambar = media baru.
 */
export const media = pgTable(
    'media',
    {
        id: text('id').primaryKey(),
        key: text('key').notNull().unique(),
        status: text('status')
            .$type<MediaStatus>()
            .notNull()
            .default('pending'),
        contentType: text('content_type').notNull(),
        sizeBytes: integer('size_bytes').notNull(),
        width: integer('width'),
        height: integer('height'),
        /** id pengguna pengunggah (tanpa FK: tabel user milik modul identity). */
        uploadedBy: text('uploaded_by').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
        confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    },
    (t) => [index('media_status_created_idx').on(t.status, t.createdAt)],
);
