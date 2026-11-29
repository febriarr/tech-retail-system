import type { VariantDto } from '../../../../../shared/index.js';
import type { VariantView } from '../../application/variant/variant-view.js';
import { presentMediaRef } from '../media-ref.presenter.js';

export function presentVariant(view: VariantView): VariantDto {
    return {
        id: view.id,
        productId: view.productId,
        sku: view.sku,
        barcode: view.barcode,
        price: view.price,
        weightGrams: view.weightGrams,
        lengthCm: view.lengthCm,
        widthCm: view.widthCm,
        heightCm: view.heightCm,
        image: presentMediaRef(view.image),
        active: view.active,
        options: view.options.map((o) => ({
            attributeId: o.attributeId,
            attributeName: o.attributeName,
            valueId: o.valueId,
            value: o.value,
        })),
    };
}
