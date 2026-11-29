import { and, asc, eq, inArray, type SQL } from 'drizzle-orm';
import type { DbExecutor } from '../../../../database/db.js';
import type {
    VariantOptionRecord,
    VariantRecord,
} from '../../application/variant/variant.query.js';
import { attribute, attributeValue } from '../attribute/attribute.schema.js';
import { productAttribute } from '../product/product.schema.js';
import { variant, variantOption } from './variant.schema.js';

/** Opsi varian beserta nama atribut/nilainya, berurutan sesuai urutan atribut produk. */
export async function selectOptionRecords(
    db: DbExecutor,
    variantIds: readonly string[],
): Promise<VariantOptionRecord[]> {
    if (variantIds.length === 0) return [];
    return db
        .select({
            variantId: variantOption.variantId,
            attributeId: variantOption.attributeId,
            attributeName: attribute.name,
            valueId: variantOption.valueId,
            value: attributeValue.value,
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
        .innerJoin(attribute, eq(attribute.id, variantOption.attributeId))
        .innerJoin(attributeValue, eq(attributeValue.id, variantOption.valueId))
        .where(inArray(variantOption.variantId, [...variantIds]))
        .orderBy(asc(productAttribute.position));
}

/** Varian yang cocok dengan `where` (berurutan `position, createdAt, id`) lengkap dengan opsinya. */
export async function selectVariantRecords(
    db: DbExecutor,
    where: SQL,
): Promise<VariantRecord[]> {
    const rows = await db
        .select()
        .from(variant)
        .where(where)
        .orderBy(asc(variant.position), asc(variant.createdAt), asc(variant.id));
    const options = await selectOptionRecords(
        db,
        rows.map((r) => r.id),
    );
    return rows.map((row) => ({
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
        options: options.filter((o) => o.variantId === row.id),
    }));
}
