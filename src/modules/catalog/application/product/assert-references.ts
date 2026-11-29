import { BrandNotFoundError } from '../../domain/brand/brand.errors.js';
import type { BrandRepository } from '../../domain/brand/brand.repository.js';
import { CategoryNotFoundError } from '../../domain/category/category.errors.js';
import type { CategoryRepository } from '../../domain/category/category.repository.js';

/** Kategori dan brand yang dirujuk produk harus ada (kosong/null = tidak merujuk). */
export async function assertProductReferences(
    categories: CategoryRepository,
    brands: BrandRepository,
    refs: {
        categoryId?: string | null | undefined;
        brandId?: string | null | undefined;
    },
): Promise<void> {
    if (refs.categoryId && !(await categories.findById(refs.categoryId)))
        throw new CategoryNotFoundError();
    if (refs.brandId && !(await brands.findById(refs.brandId)))
        throw new BrandNotFoundError();
}
