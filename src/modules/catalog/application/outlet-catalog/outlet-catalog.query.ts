import type { ProductStatus } from '../../../../../shared/index.js';
import type { ProductFilter } from '../../domain/product/product-filter.js';

export type OutletVisibility = 'all' | 'visible' | 'hidden';

export interface OutletVariantRecord {
    id: string;
    productId: string;
    sku: string;
    active: boolean;
    basePrice: number;
    priceOverride: number | null;
    hidden: boolean;
    /** Nilai opsi berurutan sesuai urutan atribut produk (bahan label). */
    optionValues: string[];
}

export interface OutletProductRecord {
    id: string;
    name: string;
    slug: string;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    coverMediaId: string | null;
    hidden: boolean;
    variants: OutletVariantRecord[];
}

/** Varian yang boleh dijual di sebuah outlet, dengan harga akhirnya. */
export interface SellableRecord {
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    basePrice: number;
    price: number;
    weightGrams: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    requiresShipping: boolean;
}

/** Sisi baca katalog per outlet. */
export abstract class OutletCatalogQuery {
    /** Produk aktif beserta status tersembunyinya di outlet, terbaru dulu; untuk layar kelola katalog outlet. */
    abstract listProducts(
        outletId: string,
        filter: ProductFilter,
        options: {
            visibility: OutletVisibility;
            overridden: boolean | undefined;
        },
        page: { limit: number; offset: number },
    ): Promise<{ items: OutletProductRecord[]; total: number }>;

    /**
     * Aturan "bisa dijual di outlet": produk `active`, varian `active`, produk dan varian tidak disembunyikan
     * di outlet. Harga akhir = override outlet, atau harga dasar.
     */
    abstract findSellable(
        outletId: string,
        variantIds: readonly string[],
    ): Promise<SellableRecord[]>;
}
