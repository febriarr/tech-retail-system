import type {
    OutletProductDto,
    OutletVariantDto,
} from '../../../../../shared/index.js';
import type {
    OutletProductView,
    OutletVariantView,
} from '../../application/outlet-catalog/outlet-catalog-view.js';
import { presentMediaRef } from '../media-ref.presenter.js';

export function presentOutletVariant(view: OutletVariantView): OutletVariantDto {
    return {
        id: view.id,
        sku: view.sku,
        label: view.label,
        active: view.active,
        basePrice: view.basePrice,
        priceOverride: view.priceOverride,
        price: view.price,
        hidden: view.hidden,
    };
}

export function presentOutletProduct(view: OutletProductView): OutletProductDto {
    return {
        id: view.id,
        name: view.name,
        slug: view.slug,
        status: view.status,
        categoryId: view.categoryId,
        brandId: view.brandId,
        cover: presentMediaRef(view.cover),
        hidden: view.hidden,
        variants: view.variants.map(presentOutletVariant),
    };
}
