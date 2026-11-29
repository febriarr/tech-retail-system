import { Injectable } from '@nestjs/common';
import { asc } from 'drizzle-orm';
import {
    BrandQuery,
    type BrandRecord,
} from '../../application/brand/brand.query.js';
import { DbContext } from '../../../transaction/index.js';
import { brand } from './brand.schema.js';

@Injectable()
export class DrizzleBrandQuery extends BrandQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async list(): Promise<BrandRecord[]> {
        const rows = await this.context.db
            .select()
            .from(brand)
            .orderBy(asc(brand.name));
        return rows.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            logoId: r.logoId,
        }));
    }
}
