import { asc, inArray } from 'drizzle-orm';
import type { DbExecutor } from '../../../../database/db.js';
import { productMedia } from './product.schema.js';

/** Gambar pertama galeri tiap produk (sampul). Produk tanpa galeri tidak muncul di peta. */
export async function selectCoverMediaIds(
    db: DbExecutor,
    productIds: readonly string[],
): Promise<Map<string, string>> {
    if (productIds.length === 0) return new Map();
    const rows = await db
        .select({
            productId: productMedia.productId,
            mediaId: productMedia.mediaId,
        })
        .from(productMedia)
        .where(inArray(productMedia.productId, [...productIds]))
        .orderBy(asc(productMedia.position));
    const covers = new Map<string, string>();
    for (const row of rows)
        if (!covers.has(row.productId)) covers.set(row.productId, row.mediaId);
    return covers;
}
