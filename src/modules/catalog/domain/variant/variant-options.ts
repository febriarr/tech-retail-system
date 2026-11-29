export type OptionsFailure =
    'missing' | 'unknown-value' | 'duplicate-attribute';

export interface ChosenOption {
    attributeId: string;
    valueId: string;
}

/**
 * Mencocokkan nilai pilihan dengan atribut produk: tiap atribut produk harus terwakili TEPAT satu nilai,
 * dan tidak boleh ada nilai dari atribut lain. Hasilnya berurutan sesuai urutan atribut produk.
 */
export function matchOptions(
    productAttributeIds: readonly string[],
    valueIds: readonly string[],
    attributeOfValue: ReadonlyMap<string, string>,
):
    | { ok: true; options: ChosenOption[] }
    | { ok: false; reason: OptionsFailure } {
    const byAttribute = new Map<string, string>();
    for (const valueId of valueIds) {
        const attributeId = attributeOfValue.get(valueId);
        if (
            attributeId === undefined ||
            !productAttributeIds.includes(attributeId)
        ) {
            return { ok: false, reason: 'unknown-value' };
        }
        if (byAttribute.has(attributeId))
            return { ok: false, reason: 'duplicate-attribute' };
        byAttribute.set(attributeId, valueId);
    }
    const options: ChosenOption[] = [];
    for (const attributeId of productAttributeIds) {
        const valueId = byAttribute.get(attributeId);
        if (valueId === undefined) return { ok: false, reason: 'missing' };
        options.push({ attributeId, valueId });
    }
    return { ok: true, options };
}

/** Kunci kombinasi untuk mendeteksi varian kembar. Produk tanpa atribut selalu berkunci kosong. */
export const combinationKey = (valueIds: readonly string[]): string =>
    [...valueIds].sort().join('|');
