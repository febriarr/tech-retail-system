import type { MediaView } from '../../../media/index.js';
import type { BrandRecord } from './brand.query.js';

export interface BrandView {
    id: string;
    name: string;
    slug: string;
    logo: MediaView | null;
}

export function toBrandView(
    record: BrandRecord,
    images: ReadonlyMap<string, MediaView>,
): BrandView {
    return {
        id: record.id,
        name: record.name,
        slug: record.slug,
        logo: (record.logoId && images.get(record.logoId)) || null,
    };
}
