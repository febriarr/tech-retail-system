import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import {
    CategoryQuery,
    type CategoryRecord,
} from '../../application/category/category.query.js';
import { CategoryNotFoundError } from '../../domain/category/category.errors.js';
import { subtreeIds } from '../../domain/category/category-tree.js';
import { DbContext } from '../../../transaction/index.js';
import { category } from './category.schema.js';

@Injectable()
export class DrizzleCategoryQuery extends CategoryQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async list(): Promise<CategoryRecord[]> {
        const rows = await this.context.db
            .select()
            .from(category)
            .orderBy(asc(category.position), asc(category.name));
        return rows.map((r) => ({
            id: r.id,
            parentId: r.parentId,
            name: r.name,
            slug: r.slug,
            position: r.position,
            imageId: r.imageId,
        }));
    }

    async subtreeIds(id: string): Promise<string[]> {
        const exists = await this.context.db
            .select({ id: category.id })
            .from(category)
            .where(eq(category.id, id));
        if (exists.length === 0) throw new CategoryNotFoundError();
        const nodes = await this.context.db
            .select({ id: category.id, parentId: category.parentId })
            .from(category)
            .orderBy(asc(category.position), asc(category.name));
        return subtreeIds(nodes, id);
    }
}
