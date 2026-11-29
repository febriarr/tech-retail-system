import { Brand } from '../../domain/brand/brand.js';
import type { brand } from './brand.schema.js';

export type BrandRow = typeof brand.$inferSelect;

export const BrandPersistenceMapper = {
    toDomain(row: BrandRow): Brand {
        return Brand.restore({
            id: row.id,
            name: row.name,
            slug: row.slug,
            logoId: row.logoId,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });
    },

    toRow(entity: Brand): BrandRow {
        return {
            id: entity.id,
            name: entity.name,
            slug: entity.slug,
            logoId: entity.logoId,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    },
};
