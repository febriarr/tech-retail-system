import {
    VariantBarcodeTakenError,
    VariantSkuTakenError,
} from '../../domain/variant/variant.errors.js';
import type { Variant } from '../../domain/variant/variant.js';
import type { VariantRepository } from '../../domain/variant/variant.repository.js';

/** SKU dan barcode varian baru belum dipakai varian mana pun (SKU diperiksa lebih dulu). */
export async function assertVariantsFree(
    repository: VariantRepository,
    variants: readonly Variant[],
): Promise<void> {
    const takenSku = (await repository.takenSkus(variants.map((v) => v.sku)))[0];
    if (takenSku !== undefined) throw new VariantSkuTakenError(takenSku);
    const takenBarcode = (
        await repository.takenBarcodes(
            variants.flatMap((v) => (v.barcode ? [v.barcode] : [])),
        )
    )[0];
    if (takenBarcode !== undefined)
        throw new VariantBarcodeTakenError(takenBarcode);
}
