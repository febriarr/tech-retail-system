export interface VariantOptionRecord {
    variantId: string;
    attributeId: string;
    attributeName: string;
    valueId: string;
    value: string;
}

export interface VariantRecord {
    id: string;
    productId: string;
    sku: string;
    barcode: string | null;
    price: number;
    weightGrams: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    imageId: string | null;
    active: boolean;
    /** Berurutan sesuai urutan atribut produk. */
    options: VariantOptionRecord[];
}

/** Sisi baca varian. */
export abstract class VariantQuery {
    abstract findById(id: string): Promise<VariantRecord | null>;

    /** Opsi beserta nama atribut/nilainya, berurutan sesuai urutan atribut produk. */
    abstract optionsOf(
        variantIds: readonly string[],
    ): Promise<VariantOptionRecord[]>;
}
