import type { MediaView } from '../../../media/index.js';
import type { CategoryRecord } from './category.query.js';

export interface CategoryView {
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    position: number;
    image: MediaView | null;
}

export function toCategoryView(
    record: CategoryRecord,
    images: ReadonlyMap<string, MediaView>,
): CategoryView {
    return {
        id: record.id,
        parentId: record.parentId,
        name: record.name,
        slug: record.slug,
        position: record.position,
        image: (record.imageId && images.get(record.imageId)) || null,
    };
}
