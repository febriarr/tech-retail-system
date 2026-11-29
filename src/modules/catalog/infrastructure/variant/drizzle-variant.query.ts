import { Injectable } from '@nestjs/common';
import {
    VariantQuery,
    type VariantOptionRecord,
    type VariantRecord,
} from '../../application/variant/variant.query.js';
import { DbContext } from '../../../transaction/index.js';
import { selectOptionRecords, selectVariantRecords } from './variant-records.js';
import { variant } from './variant.schema.js';
import { eq } from 'drizzle-orm';

@Injectable()
export class DrizzleVariantQuery extends VariantQuery {
    constructor(private readonly context: DbContext) {
        super();
    }

    async findById(id: string): Promise<VariantRecord | null> {
        const records = await selectVariantRecords(
            this.context.db,
            eq(variant.id, id),
        );
        return records[0] ?? null;
    }

    optionsOf(variantIds: readonly string[]): Promise<VariantOptionRecord[]> {
        return selectOptionRecords(this.context.db, variantIds);
    }
}
