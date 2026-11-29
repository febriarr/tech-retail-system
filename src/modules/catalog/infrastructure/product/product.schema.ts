import {
    boolean,
    index,
    integer,
    pgTable,
    primaryKey,
    text,
    timestamp,
} from 'drizzle-orm/pg-core';
import type { ProductStatus } from '../../../../../shared/index.js';
import { mediaIdColumn } from '../../../media/index.js';
import { attribute } from '../attribute/attribute.schema.js';
import { brand } from '../brand/brand.schema.js';
import { category } from '../category/category.schema.js';

/**
 * Produk company-wide (dipakai semua outlet). Harga, berat, dan SKU ada di varian.
 * `draft` -> `active` -> `archived`; hanya `active` yang bisa tampil di outlet.
 */
export const product = pgTable(
    'product',
    {
        id: text('id').primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull().unique(),
        description: text('description'),
        status: text('status')
            .$type<ProductStatus>()
            .notNull()
            .default('draft'),
        categoryId: text('category_id').references(() => category.id, {
            onDelete: 'restrict',
        }),
        brandId: text('brand_id').references(() => brand.id, {
            onDelete: 'restrict',
        }),
        /** false = barang tak berwujud (jasa/voucher): tidak butuh berat untuk kurir. */
        requiresShipping: boolean('requires_shipping').notNull().default(true),
        createdAt: timestamp('created_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index('product_category_idx').on(t.categoryId),
        index('product_brand_idx').on(t.brandId),
        index('product_status_idx').on(t.status),
    ],
);

/** Atribut yang membentuk varian produk ini (mis. Warna + Kapasitas), berurutan. */
export const productAttribute = pgTable(
    'product_attribute',
    {
        productId: text('product_id')
            .notNull()
            .references(() => product.id, { onDelete: 'cascade' }),
        attributeId: text('attribute_id')
            .notNull()
            .references(() => attribute.id, { onDelete: 'restrict' }),
        position: integer('position').notNull().default(0),
    },
    (t) => [primaryKey({ columns: [t.productId, t.attributeId] })],
);

/** Galeri produk; gambar pertama (position terkecil) adalah sampul. */
export const productMedia = pgTable(
    'product_media',
    {
        productId: text('product_id')
            .notNull()
            .references(() => product.id, { onDelete: 'cascade' }),
        mediaId: mediaIdColumn('media_id').notNull(),
        position: integer('position').notNull().default(0),
    },
    (t) => [primaryKey({ columns: [t.productId, t.mediaId] })],
);
