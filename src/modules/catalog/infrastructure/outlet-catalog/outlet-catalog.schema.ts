import {
    boolean,
    check,
    index,
    integer,
    pgTable,
    primaryKey,
    text,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { outletIdColumn } from '../../../identity/index.js';
import { product } from '../product/product.schema.js';
import { variant } from '../variant/variant.schema.js';

/**
 * Pengecualian per outlet untuk satu varian. Baris HANYA ada bila menyimpang dari bawaan
 * (tampil dengan harga dasar): `price_override` terisi dan/atau `hidden = true`.
 * Baris yang kembali normal dihapus, sehingga tabel tetap kecil walau produknya ribuan.
 */
export const variantOutlet = pgTable(
    'variant_outlet',
    {
        variantId: text('variant_id')
            .notNull()
            .references(() => variant.id, { onDelete: 'cascade' }),
        outletId: outletIdColumn(),
        /** Harga khusus outlet (rupiah bulat); null = pakai harga dasar. */
        priceOverride: integer('price_override'),
        hidden: boolean('hidden').notNull().default(false),
    },
    (t) => [
        primaryKey({ columns: [t.variantId, t.outletId] }),
        index('variant_outlet_outlet_idx').on(t.outletId),
        check(
            'variant_outlet_price_check',
            sql`${t.priceOverride} is null or ${t.priceOverride} >= 0`,
        ),
    ],
);

/** Produk yang disembunyikan di outlet tertentu (ada baris = tersembunyi). Bawaan: tampil di semua outlet. */
export const productOutletHidden = pgTable(
    'product_outlet_hidden',
    {
        productId: text('product_id')
            .notNull()
            .references(() => product.id, { onDelete: 'cascade' }),
        outletId: outletIdColumn(),
    },
    (t) => [
        primaryKey({ columns: [t.productId, t.outletId] }),
        index('product_outlet_hidden_outlet_idx').on(t.outletId),
    ],
);
