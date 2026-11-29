import type { ProductStatus } from '../../../../../shared/index.js';
import type { ProductFilter } from '../../domain/product/product-filter.js';
import type { VariantRecord } from '../variant/variant.query.js';

export interface ProductListRecord {
    id: string;
    name: string;
    slug: string;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    /** Gambar pertama galeri (sampul). */
    coverMediaId: string | null;
    variantCount: number;
    minPrice: number | null;
    maxPrice: number | null;
}

export interface ProductDetailRecord {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    requiresShipping: boolean;
    createdAt: Date;
    /** Atribut pembentuk varian, berurutan. */
    attributes: Array<{ id: string; name: string }>;
    mediaIds: string[];
    variants: VariantRecord[];
}

/** Sisi baca produk. */
export abstract class ProductQuery {
    /** Berurutan terbaru dulu (`createdAt desc, id desc`). */
    abstract list(
        filter: ProductFilter,
        page: { limit: number; offset: number },
    ): Promise<{ items: ProductListRecord[]; total: number }>;

    abstract findDetail(id: string): Promise<ProductDetailRecord | null>;
}
