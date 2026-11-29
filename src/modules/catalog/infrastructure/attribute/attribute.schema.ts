import { integer, pgTable, text, unique } from 'drizzle-orm/pg-core';

/** Atribut pembentuk varian, mis. Warna atau Kapasitas. Dipakai bersama oleh banyak produk. */
export const attribute = pgTable('attribute', {
    id: text('id').primaryKey(),
    name: text('name').notNull().unique(),
});

export const attributeValue = pgTable(
    'attribute_value',
    {
        id: text('id').primaryKey(),
        attributeId: text('attribute_id')
            .notNull()
            .references(() => attribute.id, { onDelete: 'cascade' }),
        value: text('value').notNull(),
        position: integer('position').notNull().default(0),
    },
    (t) => [
        unique('attribute_value_unique').on(t.attributeId, t.value),
        // target FK komposit dari variant_option: menjamin nilai memang milik atributnya
        unique('attribute_value_id_attribute_unique').on(t.id, t.attributeId),
    ],
);
