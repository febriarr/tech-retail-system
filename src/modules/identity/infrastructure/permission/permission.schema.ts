import { boolean, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Katalog permission. Dua sumber:
 *  - kode (`is_system = true`): disinkronkan saat boot dari definisi tiap modul; `active = false` bila sudah tidak ada di kode.
 *  - frontend (`is_system = false`): dibuat lewat API, tanpa mengubah kode.
 */
export const permission = pgTable('permission', {
    key: text('key').primaryKey(),
    description: text('description').notNull(),
    group: text('group').notNull(),
    isSystem: boolean('is_system').notNull().default(false),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});
