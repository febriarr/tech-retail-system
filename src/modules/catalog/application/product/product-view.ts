import type { ProductStatus } from '../../../../../shared/index.js';
import type { MediaReader, MediaView } from '../../../media/index.js';
import { ProductNotFoundError } from '../../domain/product/product.errors.js';
import { toVariantView, type VariantView } from '../variant/variant-view.js';
import type {
    ProductDetailRecord,
    ProductListRecord,
    ProductQuery,
} from './product.query.js';

export interface ProductView {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    requiresShipping: boolean;
    attributes: Array<{ id: string; name: string }>;
    gallery: MediaView[];
    variants: VariantView[];
    createdAt: Date;
}

export interface ProductListItemView {
    id: string;
    name: string;
    slug: string;
    status: ProductStatus;
    categoryId: string | null;
    brandId: string | null;
    cover: MediaView | null;
    variantCount: number;
    minPrice: number | null;
    maxPrice: number | null;
}

export function toProductListItemView(
    record: ProductListRecord,
    images: ReadonlyMap<string, MediaView>,
): ProductListItemView {
    return {
        id: record.id,
        name: record.name,
        slug: record.slug,
        status: record.status,
        categoryId: record.categoryId,
        brandId: record.brandId,
        cover: (record.coverMediaId && images.get(record.coverMediaId)) || null,
        variantCount: record.variantCount,
        minPrice: record.minPrice,
        maxPrice: record.maxPrice,
    };
}

export function toProductView(
    record: ProductDetailRecord,
    images: ReadonlyMap<string, MediaView>,
): ProductView {
    return {
        id: record.id,
        name: record.name,
        slug: record.slug,
        description: record.description,
        status: record.status,
        categoryId: record.categoryId,
        brandId: record.brandId,
        requiresShipping: record.requiresShipping,
        attributes: record.attributes,
        gallery: record.mediaIds.flatMap((id) => {
            const image = images.get(id);
            return image ? [image] : [];
        }),
        variants: record.variants.map((v) => toVariantView(v, images)),
        createdAt: record.createdAt,
    };
}

/** Hasil akhir baca/buat/ubah produk: produk lengkap dengan atribut, galeri, varian, dan opsinya. */
export async function readProduct(
    query: ProductQuery,
    media: MediaReader,
    id: string,
): Promise<ProductView> {
    const record = await query.findDetail(id);
    if (!record) throw new ProductNotFoundError();
    const images = await media.findByIds([
        ...record.mediaIds,
        ...record.variants.map((v) => v.imageId),
    ]);
    return toProductView(record, images);
}
