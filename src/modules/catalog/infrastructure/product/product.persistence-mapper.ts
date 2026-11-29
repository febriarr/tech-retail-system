import { Product } from '../../domain/product/product.js';
import type { product } from './product.schema.js';

export type ProductRow = typeof product.$inferSelect;

export const ProductPersistenceMapper = {
    toDomain(
        row: ProductRow,
        attributeIds: readonly string[],
        mediaIds: readonly string[],
    ): Product {
        return Product.restore({
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description,
            status: row.status,
            categoryId: row.categoryId,
            brandId: row.brandId,
            requiresShipping: row.requiresShipping,
            attributeIds: [...attributeIds],
            mediaIds: [...mediaIds],
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });
    },

    toRow(entity: Product): ProductRow {
        return {
            id: entity.id,
            name: entity.name,
            slug: entity.slug,
            description: entity.description,
            status: entity.status,
            categoryId: entity.categoryId,
            brandId: entity.brandId,
            requiresShipping: entity.requiresShipping,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    },

    toAttributeRows(entity: Product) {
        return entity.attributeIds.map((attributeId, position) => ({
            productId: entity.id,
            attributeId,
            position,
        }));
    },

    toMediaRows(entity: Product) {
        return entity.mediaIds.map((mediaId, position) => ({
            productId: entity.id,
            mediaId,
            position,
        }));
    },
};
