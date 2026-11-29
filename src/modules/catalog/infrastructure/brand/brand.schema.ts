import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { mediaIdColumn } from '../../../media/index.js';

export const brand = pgTable('brand', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    logoId: mediaIdColumn('logo_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
});
