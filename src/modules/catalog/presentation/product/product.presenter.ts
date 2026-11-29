import type {
    ProductDto,
    ProductListItemDto,
} from '../../../../../shared/index.js';
import type {
    ProductListItemView,
    ProductView,
} from '../../application/product/product-view.js';
import { presentMediaRef } from '../media-ref.presenter.js';
import { presentVariant } from '../variant/variant.presenter.js';

export function presentProduct(view: ProductView): ProductDto {
    return {
        id: view.id,
        name: view.name,
        slug: view.slug,
        description: view.description,
        status: view.status,
        categoryId: view.categoryId,
        brandId: view.brandId,
        requiresShipping: view.requiresShipping,
        attributes: view.attributes.map((a) => ({ id: a.id, name: a.name })),
        gallery: view.gallery.flatMap((g) => {
            const ref = presentMediaRef(g);
            return ref ? [ref] : [];
        }),
        variants: view.variants.map(presentVariant),
        createdAt: view.createdAt.toISOString(),
    };
}

export function presentProductListItem(
    view: ProductListItemView,
): ProductListItemDto {
    return {
        id: view.id,
        name: view.name,
        slug: view.slug,
        status: view.status,
        categoryId: view.categoryId,
        brandId: view.brandId,
        cover: presentMediaRef(view.cover),
        variantCount: view.variantCount,
        minPrice: view.minPrice,
        maxPrice: view.maxPrice,
    };
}
