import { Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { DbContext, TransactionManager } from '../../../transaction/index.js';
import { OutletCatalogRepository } from '../../domain/outlet-catalog/outlet-catalog.repository.js';
import type { OutletVariantSetting } from '../../domain/outlet-catalog/outlet-variant-setting.js';
import type { ProductFilter } from '../../domain/product/product-filter.js';
import { productFilterCondition } from '../product/product-filter.condition.js';
import { product } from '../product/product.schema.js';
import { OutletVariantSettingPersistenceMapper } from './outlet-variant-setting.persistence-mapper.js';
import { productOutletHidden, variantOutlet } from './outlet-catalog.schema.js';

const CHUNK = 1000;
const chunks = <T>(items: readonly T[]): T[][] =>
    Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, i) =>
        items.slice(i * CHUNK, (i + 1) * CHUNK),
    );

@Injectable()
export class DrizzleOutletCatalogRepository extends OutletCatalogRepository {
    constructor(
        private readonly context: DbContext,
        private readonly transactions: TransactionManager,
    ) {
        super();
    }

    async findVariantSettingForUpdate(
        outletId: string,
        variantId: string,
    ): Promise<OutletVariantSetting | null> {
        const rows = await this.context.db
            .select()
            .from(variantOutlet)
            .where(
                and(
                    eq(variantOutlet.variantId, variantId),
                    eq(variantOutlet.outletId, outletId),
                ),
            )
            .for('update');
        return rows[0]
            ? OutletVariantSettingPersistenceMapper.toDomain(rows[0])
            : null;
    }

    async saveVariantSetting(setting: OutletVariantSetting): Promise<void> {
        const row = OutletVariantSettingPersistenceMapper.toRow(setting);
        if (setting.isDefault) {
            await this.context.db
                .delete(variantOutlet)
                .where(
                    and(
                        eq(variantOutlet.variantId, row.variantId),
                        eq(variantOutlet.outletId, row.outletId),
                    ),
                );
            return;
        }
        await this.context.db
            .insert(variantOutlet)
            .values(row)
            .onConflictDoUpdate({
                target: [variantOutlet.variantId, variantOutlet.outletId],
                set: { priceOverride: row.priceOverride, hidden: row.hidden },
            });
    }

    async allProductIds(): Promise<string[]> {
        const rows = await this.context.db
            .select({ id: product.id })
            .from(product);
        return rows.map((r) => r.id);
    }

    async existingProductIds(ids: readonly string[]): Promise<string[]> {
        if (ids.length === 0) return [];
        const rows = await this.context.db
            .select({ id: product.id })
            .from(product)
            .where(inArray(product.id, [...ids]));
        return rows.map((r) => r.id);
    }

    async productIdsMatching(filter: ProductFilter): Promise<string[]> {
        const rows = await this.context.db
            .select({ id: product.id })
            .from(product)
            .where(productFilterCondition(filter));
        return rows.map((r) => r.id);
    }

    hideProducts(
        outletId: string,
        productIds: readonly string[],
    ): Promise<number> {
        return this.transactions.run(async () => {
            let affected = 0;
            for (const part of chunks(productIds)) {
                const inserted = await this.context.db
                    .insert(productOutletHidden)
                    .values(part.map((productId) => ({ productId, outletId })))
                    .onConflictDoNothing()
                    .returning({ id: productOutletHidden.productId });
                affected += inserted.length;
            }
            return affected;
        });
    }

    showProducts(
        outletId: string,
        productIds: readonly string[],
    ): Promise<number> {
        return this.transactions.run(async () => {
            let affected = 0;
            for (const part of chunks(productIds)) {
                const removed = await this.context.db
                    .delete(productOutletHidden)
                    .where(
                        and(
                            eq(productOutletHidden.outletId, outletId),
                            inArray(productOutletHidden.productId, part),
                        ),
                    )
                    .returning({ id: productOutletHidden.productId });
                affected += removed.length;
            }
            return affected;
        });
    }
}
