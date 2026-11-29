import { Variant } from '../../domain/variant/variant.js';
import type { ChosenOption } from '../../domain/variant/variant-options.js';
import type { variant, variantOption } from './variant.schema.js';

export type VariantRow = typeof variant.$inferSelect;
export type VariantOptionRow = typeof variantOption.$inferSelect;

export const VariantPersistenceMapper = {
    toDomain(row: VariantRow, options: readonly ChosenOption[]): Variant {
        return Variant.restore({
            id: row.id,
            productId: row.productId,
            sku: row.sku,
            barcode: row.barcode,
            price: row.price,
            weightGrams: row.weightGrams,
            lengthCm: row.lengthCm,
            widthCm: row.widthCm,
            heightCm: row.heightCm,
            imageId: row.imageId,
            active: row.active,
            position: row.position,
            options: options.map((o) => ({ ...o })),
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });
    },

    toRow(entity: Variant): VariantRow {
        return {
            id: entity.id,
            productId: entity.productId,
            sku: entity.sku,
            barcode: entity.barcode,
            price: entity.price,
            weightGrams: entity.weightGrams,
            lengthCm: entity.lengthCm,
            widthCm: entity.widthCm,
            heightCm: entity.heightCm,
            imageId: entity.imageId,
            active: entity.active,
            position: entity.position,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    },

    toOptionRows(entity: Variant): VariantOptionRow[] {
        return entity.options.map((o) => ({
            variantId: entity.id,
            attributeId: o.attributeId,
            valueId: o.valueId,
        }));
    },
};
