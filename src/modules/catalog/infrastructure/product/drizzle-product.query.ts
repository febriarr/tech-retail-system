import { Injectable } from '@nestjs/common';
import {
    asc,
    count,
    desc,
    eq,
    getTableColumns,
    max,
    min,
} from 'drizzle-orm';
import {
    ProductQuery,
    type ProductDetailRecord,
    type ProductListRecord,
} from '../../application/product/product.query.js';
import type { ProductFilter } from '../../domain/product/product-filter.js';
import { DbContext } from '../../../transaction/index.js';
import { selectCoverMediaIds } from './cover-media.js';
import { attribute } from '../attribute/attribute.schema.js';
import { selectVariantRecords } from '../variant/variant-records.js';
import { variant } from '../variant/variant.schema.js';
import { productFilterCondition } from './product-filter.condition.js';
import { product, productAttribute, productMedia } from './product.schema.js';

@Injectable()
export class DrizzleProductQuery extends ProductQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async list(
        filter: ProductFilter,
        page: { limit: number; offset: number },
    ): Promise<{ items: ProductListRecord[]; total: number }> {
        const db = this.context.db;
        const where = productFilterCondition(filter);
        const rows = await db
            .select({
                ...getTableColumns(product),
                variantCount: count(variant.id),
                minPrice: min(variant.price),
                maxPrice: max(variant.price),
            })
            .from(product)
            .leftJoin(variant, eq(variant.productId, product.id))
            .where(where)
            .groupBy(product.id)
            .orderBy(desc(product.createdAt), desc(product.id))
            .limit(page.limit)
            .offset(page.offset);
        const totals = await db
            .select({ total: count() })
            .from(product)
            .where(where);
        const covers = await selectCoverMediaIds(this.context.db, rows.map((r) => r.id));
        return {
            items: rows.map((r) => ({
                id: r.id,
                name: r.name,
                slug: r.slug,
                status: r.status,
                categoryId: r.categoryId,
                brandId: r.brandId,
                coverMediaId: covers.get(r.id) ?? null,
                variantCount: r.variantCount,
                minPrice: r.minPrice,
                maxPrice: r.maxPrice,
            })),
            total: totals[0]?.total ?? 0,
        };
    }

    async findDetail(id: string): Promise<ProductDetailRecord | null> {
        const db = this.context.db;
        const rows = await db.select().from(product).where(eq(product.id, id));
        const row = rows[0];
        if (!row) return null;
        const attributes = await db
            .select({ id: attribute.id, name: attribute.name })
            .from(productAttribute)
            .innerJoin(
                attribute,
                eq(attribute.id, productAttribute.attributeId),
            )
            .where(eq(productAttribute.productId, id))
            .orderBy(asc(productAttribute.position));
        const media = await db
            .select({ mediaId: productMedia.mediaId })
            .from(productMedia)
            .where(eq(productMedia.productId, id))
            .orderBy(asc(productMedia.position));
        const variants = await selectVariantRecords(
            db,
            eq(variant.productId, id),
        );
        return {
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description,
            status: row.status,
            categoryId: row.categoryId,
            brandId: row.brandId,
            requiresShipping: row.requiresShipping,
            createdAt: row.createdAt,
            attributes,
            mediaIds: media.map((m) => m.mediaId),
            variants,
        };
    }
}
