import type { ProductStatus } from '../../../../../shared/index.js';
import type { MediaView } from '../../../media/index.js';
import { optionLabel } from '../variant/variant-view.js';
import type {
    OutletProductRecord,
    OutletVariantRecord,
} from './outlet-catalog.query.js';

export interface OutletVariantView {
    id: string;
    sku: string;
    label: string;
    active: boolean;
    basePrice: number;
    priceOverride: number | null;
    /** Harga yang berlaku di outlet ini: override bila ada, selain itu harga dasar. */
    price: number;
    hidden: boolean;
}

export interface OutletProductView {
    id: string;
    name: string;
    slug: string;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    cover: MediaView | null;
    hidden: boolean;
    variants: OutletVariantView[];
}

export function toOutletVariantView(record: OutletVariantRecord): OutletVariantView {
    return {
        id: record.id,
        sku: record.sku,
        label: optionLabel(record.optionValues.map((value) => ({ value }))),
        active: record.active,
        basePrice: record.basePrice,
        priceOverride: record.priceOverride,
        price: record.priceOverride ?? record.basePrice,
        hidden: record.hidden,
    };
}

export function toOutletProductView(
    record: OutletProductRecord,
    images: ReadonlyMap<string, MediaView>,
): OutletProductView {
    return {
        id: record.id,
        name: record.name,
        slug: record.slug,
        status: record.status,
        categoryId: record.categoryId,
        brandId: record.brandId,
        cover: (record.coverMediaId && images.get(record.coverMediaId)) || null,
        hidden: record.hidden,
        variants: record.variants.map(toOutletVariantView),
    };
}
