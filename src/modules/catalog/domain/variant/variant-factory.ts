import {
    VariantBarcodeTakenError,
    VariantOptionsInvalidError,
    VariantSkuTakenError,
} from './variant.errors.js';
import {
    Variant,
    assertDimensionsComplete,
    type VariantPatch,
} from './variant.js';
import {
    combinationKey,
    matchOptions,
    type ChosenOption,
} from './variant-options.js';

type Dimension = number | null | undefined;

/** Data varian baru dari client (belum ada id/posisi/opsi terselesaikan). */
export interface NewVariantData extends VariantPatch {
    sku: string;
    price: number;
    weightGrams: number;
    lengthCm?: Dimension;
    widthCm?: Dimension;
    heightCm?: Dimension;
    optionValueIds: readonly string[];
}

/**
 * Mencocokkan nilai pilihan dengan atribut produk (tiap atribut TEPAT satu nilai). Melempar
 * `VariantOptionsInvalidError` dengan alasan bila tidak cocok.
 * `attributeOfValue`: peta `valueId -> attributeId` untuk nilai yang ada di database.
 */
export function resolveOptions(
    productAttributeIds: readonly string[],
    valueIds: readonly string[],
    attributeOfValue: ReadonlyMap<string, string>,
): ChosenOption[] {
    const result = matchOptions(productAttributeIds, valueIds, attributeOfValue);
    if (!result.ok) throw new VariantOptionsInvalidError(result.reason);
    return result.options;
}

/** Kombinasi opsi tidak boleh sama dengan varian lain dalam satu produk. */
export function assertCombinationFree(
    options: readonly ChosenOption[],
    taken: ReadonlySet<string>,
): void {
    if (taken.has(combinationKey(options.map((o) => o.valueId)))) {
        throw new VariantOptionsInvalidError('duplicate-combination');
    }
}

function assertDistinct(
    values: readonly string[],
    toError: (value: string) => Error,
): void {
    const seen = new Set<string>();
    for (const value of values) {
        if (seen.has(value)) throw toError(value);
        seen.add(value);
    }
}

/**
 * Membangun varian baru untuk satu produk (saat produk dibuat, atau saat menambah satu varian). Urutan
 * pemeriksaan: dimensi lengkap -> SKU unik dalam batch -> barcode unik dalam batch -> opsi cocok dan
 * kombinasi belum dipakai (oleh `existingCombinations` maupun varian lain dalam batch).
 * Keunikan terhadap database diperiksa pemanggil lewat repository.
 */
export function createVariants(
    context: {
        productId: string;
        attributeIds: readonly string[];
        attributeOfValue: ReadonlyMap<string, string>;
        existingCombinations: ReadonlySet<string>;
        startPosition: number;
    },
    inputs: readonly NewVariantData[],
): Variant[] {
    for (const input of inputs)
        assertDimensionsComplete(input.lengthCm, input.widthCm, input.heightCm);
    assertDistinct(
        inputs.map((i) => i.sku),
        (sku) => new VariantSkuTakenError(sku),
    );
    assertDistinct(
        inputs.flatMap((i) => (i.barcode ? [i.barcode] : [])),
        (barcode) => new VariantBarcodeTakenError(barcode),
    );

    const seen = new Set(context.existingCombinations);
    return inputs.map((input, index) => {
        const options = resolveOptions(
            context.attributeIds,
            input.optionValueIds,
            context.attributeOfValue,
        );
        assertCombinationFree(options, seen);
        seen.add(combinationKey(options.map((o) => o.valueId)));
        return Variant.create({
            productId: context.productId,
            sku: input.sku,
            barcode: input.barcode,
            price: input.price,
            weightGrams: input.weightGrams,
            lengthCm: input.lengthCm,
            widthCm: input.widthCm,
            heightCm: input.heightCm,
            imageId: input.imageId,
            active: input.active,
            position: context.startPosition + index,
            options,
        });
    });
}
