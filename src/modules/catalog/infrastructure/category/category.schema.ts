import {
    index,
    integer,
    pgTable,
    text,
    timestamp,
    type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { mediaIdColumn } from '../../../media/index.js';

/** Pohon kategori: `parent_id` menunjuk kategori lain (null = kategori utama). */
export const category = pgTable(
    'category',
    {
        id: text('id').primaryKey(),
        parentId: text('parent_id').references((): AnyPgColumn => category.id, {
            onDelete: 'restrict',
        }),
        name: text('name').notNull(),
        slug: text('slug').notNull().unique(),
        position: integer('position').notNull().default(0),
        imageId: mediaIdColumn('image_id'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [index('category_parent_idx').on(t.parentId)],
);
