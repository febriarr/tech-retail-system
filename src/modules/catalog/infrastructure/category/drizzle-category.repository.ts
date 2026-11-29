import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from '../../../../database/db.js';
import { DbContext } from '../../../transaction/index.js';
import {
    CategoryInUseError,
    CategoryNotFoundError,
} from '../../domain/category/category.errors.js';
import type { Category } from '../../domain/category/category.js';
import { CategoryRepository } from '../../domain/category/category.repository.js';
import { CategoryPersistenceMapper } from './category.persistence-mapper.js';
import { category } from './category.schema.js';

@Injectable()
export class DrizzleCategoryRepository extends CategoryRepository {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findAll(): Promise<Category[]> {
        const rows = await this.context.db
            .select()
            .from(category)
            .orderBy(asc(category.position), asc(category.name));
        return rows.map((row) => CategoryPersistenceMapper.toDomain(row));
    }

    async findById(id: string): Promise<Category | null> {
        const rows = await this.context.db
            .select()
            .from(category)
            .where(eq(category.id, id));
        return rows[0] ? CategoryPersistenceMapper.toDomain(rows[0]) : null;
    }

    async slugExists(slug: string): Promise<boolean> {
        const rows = await this.context.db
            .select({ id: category.id })
            .from(category)
            .where(eq(category.slug, slug));
        return rows.length > 0;
    }

    async add(entity: Category): Promise<void> {
        await this.context.db
            .insert(category)
            .values(CategoryPersistenceMapper.toRow(entity));
    }

    async save(entity: Category): Promise<void> {
        // slug sengaja tidak ikut diperbarui: ditetapkan saat dibuat
        const { id, slug: _slug, createdAt: _createdAt, ...columns } =
            CategoryPersistenceMapper.toRow(entity);
        const updated = await this.context.db
            .update(category)
            .set(columns)
            .where(eq(category.id, id))
            .returning({ id: category.id });
        if (updated.length === 0) throw new CategoryNotFoundError();
    }

    async delete(id: string): Promise<void> {
        try {
            await this.context.db.delete(category).where(eq(category.id, id));
        } catch (error) {
            if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
                throw new CategoryInUseError();
            }
            throw error;
        }
    }
}
