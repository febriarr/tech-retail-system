import { and, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { ProductFilter } from '../../domain/product/product-filter.js';
import { variant } from '../variant/variant.schema.js';
import { product } from './product.schema.js';
import { containsPattern } from './search.js';

/** Kondisi WHERE untuk tabel `product`; dipakai daftar produk, daftar outlet, dan aksi massal. */
export function productFilterCondition(filter: ProductFilter): SQL | undefined {
    const pattern = filter.q ? containsPattern(filter.q) : undefined;
    return and(
        pattern && filter.q
            ? or(
                  ilike(product.name, pattern),
                  sql`exists (select 1 from ${variant} where ${variant.productId} = ${product.id}
                      and (${variant.sku} ilike ${pattern} or ${variant.barcode} = ${filter.q}))`,
              )
            : undefined,
        filter.categoryIds
            ? inArray(product.categoryId, [...filter.categoryIds])
            : undefined,
        filter.brandId ? eq(product.brandId, filter.brandId) : undefined,
        filter.status ? eq(product.status, filter.status) : undefined,
    );
}
