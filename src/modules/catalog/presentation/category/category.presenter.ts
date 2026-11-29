import type { CategoryDto } from '../../../../../shared/index.js';
import type { CategoryView } from '../../application/category/category-view.js';
import { presentMediaRef } from '../media-ref.presenter.js';

export function presentCategory(view: CategoryView): CategoryDto {
    return {
        id: view.id,
        parentId: view.parentId,
        name: view.name,
        slug: view.slug,
        position: view.position,
        image: presentMediaRef(view.image),
    };
}
