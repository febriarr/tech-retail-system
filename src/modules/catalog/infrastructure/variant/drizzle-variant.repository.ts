import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, max, ne } from 'drizzle-orm';
import {
    PG_FOREIGN_KEY_VIOLATION,
    PG_UNIQUE_VIOLATION,
    pgErrorCode,
    pgUniqueViolation,
} from '../../../../database/db.js';
import { DbContext, TransactionManager } from '../../../transaction/index.js';
import {
    VariantBarcodeTakenError,
    VariantInUseError,
    VariantNotFoundError,
    VariantSkuTakenError,
} from '../../domain/variant/variant.errors.js';
import type { Variant } from '../../domain/variant/variant.js';
import { VariantRepository } from '../../domain/variant/variant.repository.js';
import type { ChosenOption } from '../../domain/variant/variant-options.js';
import { productAttribute } from '../product/product.schema.js';
import {
    VariantPersistenceMapper,
    type VariantRow,
} from './variant.persistence-mapper.js';
import { variant, variantOption } from './variant.schema.js';

@Injectable()
export class DrizzleVariantRepository extends VariantRepository {
    constructor(
        private readonly context: DbContext,
        private readonly transactions: TransactionManager,
    ) {
        super();
    }

    async findById(id: string): Promise<Variant | null> {
        const rows = await this.context.db
            .select()
            .from(variant)
            .where(eq(variant.id, id));
        return (await this.hydrate(rows))[0] ?? null;
    }

    async findByProduct(productId: string): Promise<Variant[]> {
        const rows = await this.context.db
            .select()
            .from(variant)
            .where(eq(variant.productId, productId))
            .orderBy(
                asc(variant.position),
                asc(variant.createdAt),
                asc(variant.id),
            );
        return this.hydrate(rows);
    }

    async nextPosition(productId: string): Promise<number> {
        const rows = await this.context.db
            .select({ top: max(variant.position) })
            .from(variant)
            .where(eq(variant.productId, productId));
        return (rows[0]?.top ?? -1) + 1;
    }

    async takenSkus(
        skus: readonly string[],
        excludeVariantId?: string,
    ): Promise<string[]> {
        if (skus.length === 0) return [];
        const rows = await this.context.db
            .select({ sku: variant.sku })
            .from(variant)
            .where(
                and(
                    inArray(variant.sku, [...skus]),
                    excludeVariantId
                        ? ne(variant.id, excludeVariantId)
                        : undefined,
                ),
            );
        return rows.map((r) => r.sku);
    }

    async takenBarcodes(
        barcodes: readonly string[],
        excludeVariantId?: string,
    ): Promise<string[]> {
        if (barcodes.length === 0) return [];
        const rows = await this.context.db
            .select({ barcode: variant.barcode })
            .from(variant)
            .where(
                and(
                    inArray(variant.barcode, [...barcodes]),
                    excludeVariantId
                        ? ne(variant.id, excludeVariantId)
                        : undefined,
                ),
            );
        return rows.flatMap((r) => (r.barcode === null ? [] : [r.barcode]));
    }

    async add(variants: readonly Variant[]): Promise<void> {
        if (variants.length === 0) return;
        try {
            await this.transactions.run(async () => {
                await this.context.db
                    .insert(variant)
                    .values(variants.map((v) => VariantPersistenceMapper.toRow(v)));
                const options = variants.flatMap((v) =>
                    VariantPersistenceMapper.toOptionRows(v),
                );
                if (options.length > 0) {
                    await this.context.db.insert(variantOption).values(options);
                }
            });
        } catch (error) {
            throw translateUnique(error);
        }
    }

    async save(entity: Variant): Promise<void> {
        try {
            await this.transactions.run(async () => {
                const { id, productId: _p, createdAt: _c, ...columns } =
                    VariantPersistenceMapper.toRow(entity);
                const updated = await this.context.db
                    .update(variant)
                    .set(columns)
                    .where(eq(variant.id, id))
                    .returning({ id: variant.id });
                if (updated.length === 0) throw new VariantNotFoundError();

                const stored = await this.context.db
                    .select()
                    .from(variantOption)
                    .where(eq(variantOption.variantId, id));
                const key = (o: { attributeId: string; valueId: string }) =>
                    `${o.attributeId}:${o.valueId}`;
                const storedKeys = new Set(stored.map(key));
                const desired = VariantPersistenceMapper.toOptionRows(entity);
                const unchanged =
                    stored.length === desired.length &&
                    desired.every((o) => storedKeys.has(key(o)));
                if (unchanged) return;
                await this.context.db
                    .delete(variantOption)
                    .where(eq(variantOption.variantId, id));
                if (desired.length > 0) {
                    await this.context.db.insert(variantOption).values(desired);
                }
            });
        } catch (error) {
            throw translateUnique(error);
        }
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(variant).where(eq(variant.id, id));
        } catch (error) {
            if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
                throw new VariantInUseError();
            }
            throw error;
        }
    }

    /** Memuat opsi semua varian sekaligus, berurutan sesuai urutan atribut produk. */
    private async hydrate(rows: VariantRow[]): Promise<Variant[]> {
        if (rows.length === 0) return [];
        const options = await this.context.db
            .select({
                variantId: variantOption.variantId,
                attributeId: variantOption.attributeId,
                valueId: variantOption.valueId,
            })
            .from(variantOption)
            .innerJoin(variant, eq(variant.id, variantOption.variantId))
            .innerJoin(
                productAttribute,
                and(
                    eq(productAttribute.productId, variant.productId),
                    eq(productAttribute.attributeId, variantOption.attributeId),
                ),
            )
            .where(
                inArray(
                    variantOption.variantId,
                    rows.map((r) => r.id),
                ),
            )
            .orderBy(asc(productAttribute.position));
        return rows.map((row) => {
            const chosen: ChosenOption[] = options
                .filter((o) => o.variantId === row.id)
                .map((o) => ({ attributeId: o.attributeId, valueId: o.valueId }));
            return VariantPersistenceMapper.toDomain(row, chosen);
        });
    }
}

/** Balapan dua request dengan SKU/barcode sama lolos pra-cek, tetapi ditangkap constraint unik. */
function translateUnique(error: unknown): unknown {
    if (pgErrorCode(error) !== PG_UNIQUE_VIOLATION) return error;
    const { constraint, value = '' } = pgUniqueViolation(error);
    if (constraint === 'variant_sku_unique') return new VariantSkuTakenError(value);
    if (constraint === 'variant_barcode_unique')
        return new VariantBarcodeTakenError(value);
    return error;
}
