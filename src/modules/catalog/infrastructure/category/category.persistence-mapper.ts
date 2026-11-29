import { Category } from '../../domain/category/category.js';
import type { category } from './category.schema.js';

export type CategoryRow = typeof category.$inferSelect;

export const CategoryPersistenceMapper = {
    toDomain(row: CategoryRow): Category {
        return Category.restore({
            id: row.id,
            parentId: row.parentId,
            name: row.name,
            slug: row.slug,
            position: row.position,
            imageId: row.imageId,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });
    },

    toRow(entity: Category): CategoryRow {
        return {
            id: entity.id,
            parentId: entity.parentId,
            name: entity.name,
            slug: entity.slug,
            position: entity.position,
            imageId: entity.imageId,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    },
};
