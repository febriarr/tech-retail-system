import type { BrandDto } from '../../../../../shared/index.js';
import type { BrandView } from '../../application/brand/brand-view.js';
import { presentMediaRef } from '../media-ref.presenter.js';

export function presentBrand(view: BrandView): BrandDto {
    return {
        id: view.id,
        name: view.name,
        slug: view.slug,
        logo: presentMediaRef(view.logo),
    };
}
