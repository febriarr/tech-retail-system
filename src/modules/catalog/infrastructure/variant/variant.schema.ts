import {
    boolean,
    check,
    foreignKey,
    index,
    integer,
    pgTable,
    primaryKey,
    text,
    timestamp,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { mediaIdColumn } from '../../../media/index.js';
import { attribute, attributeValue } from '../attribute/attribute.schema.js';
import { product } from '../product/product.schema.js';

/**
 * Varian = unit yang dijual: punya SKU, harga dasar, dan data pengiriman.
 *  - `price`: harga dasar company-wide (rupiah bulat). Outlet menimpanya lewat `variant_outlet`.
 *  - `weight_grams` + `*_cm`: bahan tarif kurir (berat aktual vs volumetrik p x l x t / 6000).
 */
export const variant = pgTable(
    'variant',
    {
        id: text('id').primaryKey(),
        productId: text('product_id')
            .notNull()
            .references(() => product.id, { onDelete: 'cascade' }),
        sku: text('sku').notNull().unique(),
        barcode: text('barcode').unique(),
        price: integer('price').notNull(),
        weightGrams: integer('weight_grams').notNull().default(0),
        lengthCm: integer('length_cm'),
        widthCm: integer('width_cm'),
        heightCm: integer('height_cm'),
        imageId: mediaIdColumn('image_id'),
        active: boolean('active').notNull().default(true),
        position: integer('position').notNull().default(0),
        createdAt: timestamp('created_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index('variant_product_idx').on(t.productId),
        check('variant_price_check', sql`${t.price} >= 0`),
        check('variant_weight_check', sql`${t.weightGrams} >= 0`),
        check(
            'variant_dimensions_check',
            sql`(${t.lengthCm} is null and ${t.widthCm} is null and ${t.heightCm} is null)
                or (${t.lengthCm} > 0 and ${t.widthCm} > 0 and ${t.heightCm} > 0)`,
        ),
    ],
);

/** Pilihan varian: satu nilai untuk tiap atribut produk (mis. Warna=Hitam, Kapasitas=256GB). */
export const variantOption = pgTable(
    'variant_option',
    {
        variantId: text('variant_id')
            .notNull()
            .references(() => variant.id, { onDelete: 'cascade' }),
        attributeId: text('attribute_id')
            .notNull()
            .references(() => attribute.id, { onDelete: 'restrict' }),
        valueId: text('value_id').notNull(),
    },
    (t) => [
        primaryKey({ columns: [t.variantId, t.attributeId] }),
        // nilai harus milik atributnya (FK komposit)
        foreignKey({
            columns: [t.valueId, t.attributeId],
            foreignColumns: [attributeValue.id, attributeValue.attributeId],
            name: 'variant_option_value_fk',
        }).onDelete('restrict'),
    ],
);
