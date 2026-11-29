import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import {
    PG_FOREIGN_KEY_VIOLATION,
    PG_UNIQUE_VIOLATION,
    pgErrorCode,
} from '../../../../database/db.js';
import { DbContext } from '../../../transaction/index.js';
import {
    BrandExistsError,
    BrandInUseError,
    BrandNotFoundError,
} from '../../domain/brand/brand.errors.js';
import type { Brand } from '../../domain/brand/brand.js';
import { BrandRepository } from '../../domain/brand/brand.repository.js';
import { BrandPersistenceMapper } from './brand.persistence-mapper.js';
import { brand } from './brand.schema.js';

@Injectable()
export class DrizzleBrandRepository extends BrandRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findById(id: string): Promise<Brand | null> {
        const rows = await this.context.db
            .select()
            .from(brand)
            .where(eq(brand.id, id));
        return rows[0] ? BrandPersistenceMapper.toDomain(rows[0]) : null;
    }

    async slugExists(slug: string): Promise<boolean> {
        const rows = await this.context.db
            .select({ id: brand.id })
            .from(brand)
            .where(eq(brand.slug, slug));
        return rows.length > 0;
    }

    async add(entity: Brand): Promise<void> {
        try {
            await this.context.db
                .insert(brand)
                .values(BrandPersistenceMapper.toRow(entity));
        } catch (error) {
            throw translateUnique(error);
        }
    }

    async save(entity: Brand): Promise<void> {
        const { id, createdAt: _createdAt, ...columns } =
            BrandPersistenceMapper.toRow(entity);
        try {
            const updated = await this.context.db
                .update(brand)
                .set(columns)
                .where(eq(brand.id, id))
                .returning({ id: brand.id });
            if (updated.length === 0) throw new BrandNotFoundError();
        } catch (error) {
            throw translateUnique(error);
        }
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(brand).where(eq(brand.id, id));
        } catch (error) {
            if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
                throw new BrandInUseError();
            }
            throw error;
        }
    }
}

function translateUnique(error: unknown): unknown {
    return pgErrorCode(error) === PG_UNIQUE_VIOLATION
        ? new BrandExistsError()
        : error;
}
