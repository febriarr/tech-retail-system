import type { MediaView } from '../../../media/index.js';
import type { VariantRecord } from './variant.query.js';

export interface VariantView {
    id: string;
    productId: string;
    sku: string;
    barcode: string | null;
    price: number;
    weightGrams: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    image: MediaView | null;
    active: boolean;
    options: Array<{
        attributeId: string;
        attributeName: string;
        valueId: string;
        value: string;
    }>;
}

export function toVariantView(
    record: VariantRecord,
    images: ReadonlyMap<string, MediaView>,
): VariantView {
    return {
        id: record.id,
        productId: record.productId,
        sku: record.sku,
        barcode: record.barcode,
        price: record.price,
        weightGrams: record.weightGrams,
        lengthCm: record.lengthCm,
        widthCm: record.widthCm,
        heightCm: record.heightCm,
        image: (record.imageId && images.get(record.imageId)) || null,
        active: record.active,
        options: record.options.map((o) => ({
            attributeId: o.attributeId,
            attributeName: o.attributeName,
            valueId: o.valueId,
            value: o.value,
        })),
    };
}

/** Label kombinasi opsi untuk tampilan ringkas, mis. "Hitam / 256GB". Kosong bila tanpa opsi. */
export const optionLabel = (options: readonly { value: string }[]): string =>
    options.map((o) => o.value).join(' / ');
