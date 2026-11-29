import { Injectable } from '@nestjs/common';
import {
    and,
    asc,
    count,
    desc,
    eq,
    getTableColumns,
    inArray,
    sql,
    type SQL,
} from 'drizzle-orm';
import {
    OutletCatalogQuery,
    type OutletProductRecord,
    type OutletVariantRecord,
    type OutletVisibility,
    type SellableRecord,
} from '../../application/outlet-catalog/outlet-catalog.query.js';
import type { ProductFilter } from '../../domain/product/product-filter.js';
import { DbContext } from '../../../transaction/index.js';
import { selectCoverMediaIds } from '../product/cover-media.js';
import { productFilterCondition } from '../product/product-filter.condition.js';
import { product } from '../product/product.schema.js';
import { selectOptionRecords } from '../variant/variant-records.js';
import { variant } from '../variant/variant.schema.js';
import { productOutletHidden, variantOutlet } from './outlet-catalog.schema.js';

@Injectable()
export class DrizzleOutletCatalogQuery extends OutletCatalogQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async listProducts(
        outletId: string,
        filter: ProductFilter,
        options: {
            visibility: OutletVisibility;
            overridden: boolean | undefined;
        },
        page: { limit: number; offset: number },
    ): Promise<{ items: OutletProductRecord[]; total: number }> {
        const db = this.context.db;
        const hidden = hiddenIn(outletId);
        const where = and(
            productFilterCondition({ ...filter, status: 'active' }),
            options.visibility === 'hidden' ? hidden : undefined,
            options.visibility === 'visible' ? sql`not ${hidden}` : undefined,
            options.overridden ? hasOverride(outletId) : undefined,
        );
        const rows = await db
            .select({
                ...getTableColumns(product),
                hiddenInOutlet: sql<boolean>`${hidden}`,
            })
            .from(product)
            .where(where)
            .orderBy(desc(product.createdAt), desc(product.id))
            .limit(page.limit)
            .offset(page.offset);
        const totals = await db
            .select({ total: count() })
            .from(product)
            .where(where);

        const ids = rows.map((r) => r.id);
        const variants = await this.variantsOf(outletId, ids);
        const covers = await selectCoverMediaIds(this.context.db, ids);
        return {
            items: rows.map((row) => ({
                id: row.id,
                name: row.name,
                slug: row.slug,
                status: row.status,
                categoryId: row.categoryId,
                brandId: row.brandId,
                coverMediaId: covers.get(row.id) ?? null,
                hidden: row.hiddenInOutlet,
                variants: variants.filter((v) => v.productId === row.id),
            })),
            total: totals[0]?.total ?? 0,
        };
    }

    async findSellable(
        outletId: string,
        variantIds: readonly string[],
    ): Promise<SellableRecord[]> {
        if (variantIds.length === 0) return [];
        return this.context.db
            .select({
                variantId: variant.id,
                productId: product.id,
                productName: product.name,
                sku: variant.sku,
                basePrice: variant.price,
                price: sql<number>`coalesce(${variantOutlet.priceOverride}, ${variant.price})`.mapWith(
                    Number,
                ),
                weightGrams: variant.weightGrams,
                lengthCm: variant.lengthCm,
                widthCm: variant.widthCm,
                heightCm: variant.heightCm,
                requiresShipping: product.requiresShipping,
            })
            .from(variant)
            .innerJoin(product, eq(product.id, variant.productId))
            .leftJoin(
                variantOutlet,
                and(
                    eq(variantOutlet.variantId, variant.id),
                    eq(variantOutlet.outletId, outletId),
                ),
            )
            .where(
                and(
                    inArray(variant.id, [...variantIds]),
                    eq(product.status, 'active'),
                    eq(variant.active, true),
                    sql`not ${hiddenIn(outletId)}`,
                    sql`coalesce(${variantOutlet.hidden}, false) = false`,
                ),
            );
    }

    /** Varian beserta pengecualian outlet-nya (override harga / tersembunyi) dan nilai opsinya. */
    private async variantsOf(
        outletId: string,
        productIds: readonly string[],
    ): Promise<OutletVariantRecord[]> {
        if (productIds.length === 0) return [];
        const rows = await this.context.db
            .select({
                ...getTableColumns(variant),
                priceOverride: variantOutlet.priceOverride,
                hiddenInOutlet: sql<boolean>`coalesce(${variantOutlet.hidden}, false)`,
            })
            .from(variant)
            .leftJoin(
                variantOutlet,
                and(
                    eq(variantOutlet.variantId, variant.id),
                    eq(variantOutlet.outletId, outletId),
                ),
            )
            .where(inArray(variant.productId, [...productIds]))
            .orderBy(
                asc(variant.position),
                asc(variant.createdAt),
                asc(variant.id),
            );
        const options = await selectOptionRecords(
            this.context.db,
            rows.map((r) => r.id),
        );
        return rows.map((row) => ({
            id: row.id,
            productId: row.productId,
            sku: row.sku,
            active: row.active,
            basePrice: row.price,
            priceOverride: row.priceOverride,
            hidden: row.hiddenInOutlet,
            optionValues: options
                .filter((o) => o.variantId === row.id)
                .map((o) => o.value),
        }));
    }
}

/** Subquery: produk ini disembunyikan di outlet. */
function hiddenIn(outletId: string): SQL {
    return sql`exists (select 1 from ${productOutletHidden} where ${productOutletHidden.productId} = ${product.id}
        and ${productOutletHidden.outletId} = ${outletId})`;
}

/** Subquery: ada varian produk ini dengan harga khusus di outlet. */
function hasOverride(outletId: string): SQL {
    return sql`exists (select 1 from ${variantOutlet} join ${variant} on ${variant.id} = ${variantOutlet.variantId}
        where ${variant.productId} = ${product.id} and ${variantOutlet.outletId} = ${outletId}
        and ${variantOutlet.priceOverride} is not null)`;
}
