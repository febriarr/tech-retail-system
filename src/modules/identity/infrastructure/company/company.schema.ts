import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema.js';

/** Id baris tunggal. */
export const COMPANY_ROW_ID = 'company';

/**
 * Satu instalasi = satu perusahaan. Baris tunggal (`id = 'company'`) sekaligus penanda "sudah setup":
 * primary key tetap membuat setup yang berlomba otomatis ditolak oleh database.
 */
export const company = pgTable('company', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    ownerUserId: text('owner_user_id').references(() => user.id, {
        onDelete: 'restrict',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});
