import type { ProductStatus } from '../../../../../shared/index.js';

export interface ProductFilter {
    /** Mencari nama produk, atau SKU / barcode salah satu variannya. */
    q?: string | undefined;
    /** Id kategori yang diterima (sudah termasuk sub-kategori). */
    categoryIds?: readonly string[] | undefined;
    brandId?: string | undefined;
    status?: ProductStatus | undefined;
}
